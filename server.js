const app = require('./app');

const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`Clinic Appointments server listening on http://localhost:${port}`);
});
