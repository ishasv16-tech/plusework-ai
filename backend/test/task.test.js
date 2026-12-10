import  express from 'express';
import mongoose from 'mongoose';
import taskRouter from '../routes/tasks.js';
import requireAuth from '../middleware/auth.js';
import {MongoMemoryServer} from 'mongodb-memory-server';
import {describe} from "jest/globals";
import request from 'supertest';
import jwt from 'jsonwebtoken';
const app=new express();
app.use(express.json());
app.use("/api/tasks",requireAuth,taskRouter);
//const  mongodb=MongoMemoryServer.create();
//mongoose.connect(dbURI);
mongoose.connect("mongodb://localhost:27017/Pulse-Ai");
;    let owner="sedfghvhjbj234567u6fg78uio2j"
    const token=jwt.sign(
        {
            userId:owner,role:"Member"},
            'some-random-long-string',
            {expiresIn:'1d'}
    );
    describe("Test task based API calls/paths",()=>{
    test("should create a new task without error",async()=>{
        const response=await request(app).
        post("/api/tasks").
        set({"Authorization":"Bearer <token>"}).
        send({
            "owner": owner,
            "title": "Task 1 from the test API",
          
        })
        expect(response.body.title).toBe("Task 1 from the test API");
        expect(response.body.userId).toBe(owner);
    })
})