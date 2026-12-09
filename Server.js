process.loadEnvFile(); // Loads environment variables from .env file
const http = require('node:http');
const { sendOtp, verifyOtp } = require('./functions/mailAuth.JS');

const port = Number(process.env.PORT) || 3000;
const server = http.createServer((req, res) => { //Create a response request server, use the frontend to send inputs here
  if (req.method === 'GET' && req.url === '/') {
   
    return;
  }
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
}); // This should listen to requests and send requests back accordingly to frontend but for now its eimpty

server.listen(port, () => {
  console.log(`Server listening at http://localhost:${port}`); //Doesn't do anything as of right now just listens, its not meant to have any functionality yet
});