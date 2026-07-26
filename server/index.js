// server/index.js
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const detectRouter = require('./routes/detect');
const narrateRouter = require('./routes/narrate');
const familyRouter = require('./routes/family');
const goalRouter = require('./routes/goal');
const callRouter = require('./routes/call');
// const cascadeRouter = require('./routes/cascade'); // optional

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors()); // or { origin: 'http://localhost:5173' }
app.use(bodyParser.json());

app.use('/api/detect', detectRouter);
app.use('/api/narrate', narrateRouter);
app.use('/api/family', familyRouter);
app.use('/api/goal', goalRouter);
app.use('/api/call', callRouter);
// app.use('/api/cascade', cascadeRouter);

app.listen(PORT, () => {
  console.log(`RouteWise backend running on http://localhost:${PORT}`);
});