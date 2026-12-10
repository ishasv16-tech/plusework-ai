import http from "http";
import {server} from "socket.io"
import { logger } from "../config/loger.js";
const server =http.ceteserver();
const io=new server(srver);
io.on("connection",(Socket)=>{
    logger.info("A user connected");
})