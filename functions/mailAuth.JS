const nodemailer = require('nodemailer');
const { createHash, randomBytes, randomInt, timingSafeEqual } = require('node:crypto');
 // It is important to use timingSafeEqual to prevent timing attacks when comparing OTPs.

const configuredOtpTtlMs = Number(process.env.OTP_TTL_MS);
const OTP_TTL_MS =
  Number.isFinite(configuredOtpTtlMs) && configuredOtpTtlMs > 0
    ? configuredOtpTtlMs
    : 5 * 60 * 1000;
const SIGNUP_PROOF_TTL_MS = OTP_TTL_MS;

const configuredMaxOtpAttempts = Number(process.env.MAX_OTP_ATTEMPTS);
const MAX_OTP_ATTEMPTS =
  Number.isInteger(configuredMaxOtpAttempts) && configuredMaxOtpAttempts > 0
    ? configuredMaxOtpAttempts
    : 5;

const pendingOtps = new Map();
const lastOtpRequestAt = new Map();
const signupProofs = new Map();
// These maps store what Otp is pending and also when last opt was requested.

const configuredCooldownMs = Number(process.env.CoolDownOnMailRequest);
const OTP_RESEND_COOLDOWN_MS =
  Number.isFinite(configuredCooldownMs) && configuredCooldownMs > 0
    ? configuredCooldownMs
    : 60000;
// Cooldown period for resending OTPs (1 minute)

const configuredCleanupIntervalMs = Number(process.env.OTP_CLEANUP_INTERVAL_MS);
const OTP_CLEANUP_INTERVAL_MS =
  Number.isFinite(configuredCleanupIntervalMs) && configuredCleanupIntervalMs > 0
    ? configuredCleanupIntervalMs
    : 60 * 1000;
const otpCleanupTimer = setInterval(() => {
  const now = Date.now();

  for (const [recipient, pending] of pendingOtps) {
    if (now >= pending.expiresAt) {
      pendingOtps.delete(recipient);
    }
  }

  for (const [recipient, lastRequestAt] of lastOtpRequestAt) {
    if (now - lastRequestAt >= OTP_RESEND_COOLDOWN_MS) {
      lastOtpRequestAt.delete(recipient);
    }
  }

  for (const [proofHash, proof] of signupProofs) {
    if (now >= proof.expiresAt) {
      signupProofs.delete(proofHash);
    }
  }
}, OTP_CLEANUP_INTERVAL_MS);
otpCleanupTimer.unref(); // Sweep old unused idle entries  

const transporter = nodemailer.createTransport({
  service: process.env.MailService,
  auth: {
    user: process.env.Mail_transporter_mail,
    pass: process.env.Mail_transporter_pass,
  },
});/*This basically defines who and which service is sending mail and
 the stuff is hidden in .env file for security reasons
*/

function sendMail(mailOptions) {
  return transporter.sendMail(mailOptions);
} 
/* sends an email to the provided mail. It returns a promise that resolves when 
the email is sent successfully or rejects if there is an error.
*/

function normalizeEmail(email) {
  if (typeof email !== 'string' || !email.trim()) {
    const error = new TypeError('A recipient email address is required');
    error.appCode = 'INVALID_EMAIL';
    throw error; 
    // Stable code lets Server.js map this to an HTTP 400 response.
  } 
  return email.trim().toLowerCase();
}
// Above is done purely for consistency and Case insensitivity. 

function hashSignupProof(proof) {
  return createHash('sha256').update(proof).digest('hex');
}

function issueSignupProof(email) {
  for (const [proofHash, proof] of signupProofs) {
    if (proof.email === email) {
      signupProofs.delete(proofHash);
    }
  }

  const proof = randomBytes(32).toString('base64url');
  signupProofs.set(hashSignupProof(proof), {
    email,
    expiresAt: Date.now() + SIGNUP_PROOF_TTL_MS,
  });
  return proof;
}

function consumeSignupProof(proof) {
  if (typeof proof !== 'string' || !proof) {
    return null;
  }

  const proofHash = hashSignupProof(proof);
  const pending = signupProofs.get(proofHash);
  if (!pending) {
    return null;
  }

  signupProofs.delete(proofHash);
  if (Date.now() >= pending.expiresAt) {
    return null;
  }

  return pending.email;
}

async function sendOtp(email) {
  const recipient = normalizeEmail(email); 
  const now = Date.now(); // Save the request time for checking the cooldown
  const lastRequestAt = lastOtpRequestAt.get(recipient); 

  if (lastRequestAt !== undefined && now - lastRequestAt < OTP_RESEND_COOLDOWN_MS) //Cooldown ability
    {
    const retryAfterSeconds = Math.ceil(
      (OTP_RESEND_COOLDOWN_MS - (now - lastRequestAt)) / 1000
    );
    const error = new Error('Please wait before requesting another OTP');
    error.appCode = 'OTP_REQUEST_COOLDOWN';
    error.retryAfterSeconds = retryAfterSeconds;
    throw error;
  }

  lastOtpRequestAt.set(recipient, now); // In the map update last request

  const otp = String(randomInt(100000, 1000000));

  try {
    await sendMail({
      to: recipient,
      subject: 'Your JanConnect verification code',
      text: `Your OTP is ${otp}. It expires in 5 minutes.`,
      html: `<p>Your OTP is <strong>${otp}</strong>.</p><p>It expires in 5 minutes.</p>`,
    });
  } catch (error) {
    if (lastOtpRequestAt.get(recipient) === now) {
      lastOtpRequestAt.delete(recipient); // allow retry if email sending failed and not get trapped by cd
    }
    throw error;
  }

  const sentAt = Date.now();
  for (const [pendingRecipient, pending] of pendingOtps) {
    if (sentAt >= pending.expiresAt) {
      pendingOtps.delete(pendingRecipient);
    }
  }

  pendingOtps.set(recipient, {
    code: otp,
    expiresAt: sentAt + OTP_TTL_MS,
    attempts: 0,
  }); // Set pending Otp for this recipient as key and their data on when its exiring what the code is and attempt number too.

  return otp;
}

function verifyOtp(email, submittedOtp) {
  const recipient = normalizeEmail(email);
  const pending = pendingOtps.get(recipient); // get the otp requested for this mail /recepient 

  if (!pending) {
    return false;
  }

  if (Date.now() >= pending.expiresAt || pending.attempts >= MAX_OTP_ATTEMPTS) {
    pendingOtps.delete(recipient);
    return false;
  }

  if (typeof submittedOtp !== 'string' || !/^\d{6}$/.test(submittedOtp)) {
    pending.attempts += 1;
    return false;
  } // Check if otp submitted is six digits and a string or not.

  const matches = timingSafeEqual(
    Buffer.from(pending.code),
    Buffer.from(submittedOtp),
  );
 // Compare all bytes to see if otps are equal
  if (!matches) {
    pending.attempts += 1;
    return false;
  }
  pendingOtps.delete(recipient);
  return issueSignupProof(recipient);
}

module.exports = { consumeSignupProof, sendOtp, verifyOtp };
