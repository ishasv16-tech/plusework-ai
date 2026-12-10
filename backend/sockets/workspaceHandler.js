import Map from "../models/wsUserMap.js";
const workspaceHandler = () => {
    joinRoom= async (userId,workspaceId)=>{
        const isValid=await Map.findById({userId:userId,workspaceId})
        if(!isValid){
            return new Error("User is not a member of this workspace");
        }
        isObjectIdOrHexString.in(`user${userId}`).socketsJoin(`workspace${workspaceId}`)
    }
    leaveRoom=()=>{
        async (userId,workspaceId)=>{
        const isValid=await Map.findById({userId:userId,workspaceId})
        if(isValid){
            return new Error("User is not a member of this workspace  ,remove them from the workspace");
        }
        isObjectIdOrHexString.in(`user${userId}`).socketsleave(`workspace${workspaceId}`)
    }

    }
    broadcastToRoom=(io, socket, workspaceId, event, payload)=>{
        if (!io || !socket) {
            return new Error("Socket server and socket are required");
        }
        if (!workspaceId) {
            return new Error("Workspace ID is required");
        }
        if (!event) {
            return new Error("Event name is required");
        }

        const room = `workspace${workspaceId}`;
        return io.to(room).emit(event, payload);
    }

}
export default workspaceHandler;
