import express from 'express';
import eventRoute from './routes/events';

const app = express();
const port = 3001;

app.use("/events", eventRoute);

app.listen(port, () => {
    console.log(`Server running on port ${port}`)
});