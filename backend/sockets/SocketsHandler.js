import { logger } from "../config/loger.js";

const socketHandler=(io)=>{
    io.on("connection", (socket) => {
        logger.info("A user connected with id", socket.id);

        socket.on("send_message", (data) => {
            logger.info("Received message:", data);
            socket.emit("receive_message",{
                response:"Message received successfully",
             data});
        })
        socket.on("disconnect", () => {
            logger.info("A user disconnected");
        });
    });
};