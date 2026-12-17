import { Router } from 'express';
import { getCurrentEvent } from '../db/events';

const router = Router();
const port = 3000;


router.get("/current", async (req,res) => {
    try {
        const result = await getCurrentEvent();
        if (!result) {
            return res.status(404).json({
                error: "No active events"
            });
        }

        res.json({
            result,
        });
            }        catch (error) {
    console.log("CATCH BLOCK REACHED");
    console.error("Actual error:", error);

    res.status(500).json({
        error: "Server error"
    });
        // res.status(500).json({error: "Server error"})
    } 
});

export default router;