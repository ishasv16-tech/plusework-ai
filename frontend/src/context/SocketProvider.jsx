import { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthProvider";

const SocketContext = createContext(null);
export const useSocket = () => useContext(SocketContext);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState("");
  const [activity, setActivity] = useState([
    { id: 1, text: "Workspace connected", time: "just now" },
  ]);
  const [notifications, setNotifications] = useState([]);
  const addActivity = (text) =>
    setActivity((a) => [{ id: Date.now(), text, time: "just now" }, ...a].slice(0, 20));

  useEffect(() => {
    if (!user) {
      setSocket(null);
      setWorkspaces([]);
      setActiveWorkspaceId("");
      return;
    }

    const connection = io(import.meta.env.VITE_BACKEND_URL || "http://localhost:3000", {
      withCredentials: true,
      transports: ["websocket", "polling"],
    });
    setSocket(connection);

    connection.on("connect", () => {
      connection.emit("workspace:list", (response) => {
        if (response?.ok) setWorkspaces(response.workspaces);
      });
    });
    connection.on("workspace:created", (workspace) => {
      const workspaceId = workspace.id || workspace._id;
      setWorkspaces((current) => [
        workspace,
        ...current.filter((item) => (item.id || item._id) !== workspaceId),
      ]);
      setActiveWorkspaceId(workspaceId);
      addActivity(`You created the “${workspace.name}” workspace`);
    });
    connection.on("workspace:memberJoined", ({ workspaceId, user: member }) => {
      if (member) addActivity(`${member.name || member.email} joined workspace ${workspaceId}`);
    });
    connection.on("workspace:memberLeft", ({ workspaceId, user: member }) => {
      if (member) addActivity(`${member.name || member.email} left workspace ${workspaceId}`);
    });
    connection.on("workspace:activity", (activityPayload) => {
      addActivity(activityPayload?.payload?.text || "Workspace activity received");
    });

    return () => connection.disconnect();
  }, [user]);

  const createWorkspace = (name) =>
    new Promise((resolve, reject) => {
      if (!socket) {
        reject(new Error("Workspace connection is not ready."));
        return;
      }
      socket.emit("workspace:create", { name }, (response) => {
        if (response?.ok) resolve(response.workspace);
        else reject(new Error(response?.message || "Could not create the workspace."));
      });
    });

  const joinWorkspace = (workspaceId) =>
    new Promise((resolve, reject) => {
      if (!socket) {
        reject(new Error("Workspace connection is not ready."));
        return;
      }
      socket.emit("workspace:join", { workspaceId }, (response) => {
        if (response?.ok) {
          setActiveWorkspaceId(workspaceId);
          resolve(response.workspace);
        } else {
          reject(new Error(response?.message || "Could not join the workspace."));
        }
      });
    });

  const leaveWorkspace = (workspaceId) =>
    new Promise((resolve, reject) => {
      if (!socket) {
        reject(new Error("Workspace connection is not ready."));
        return;
      }
      socket.emit("workspace:leave", { workspaceId }, (response) => {
        if (response?.ok) {
          setActiveWorkspaceId((current) => current === workspaceId ? "" : current);
          resolve();
        } else {
          reject(new Error(response?.message || "Could not leave the workspace."));
        }
      });
    });

  const broadcastToWorkspace = (workspaceId, event, payload = {}) =>
    new Promise((resolve, reject) => {
      if (!socket) {
        reject(new Error("Workspace connection is not ready."));
        return;
      }
      socket.emit("workspace:broadcast", { workspaceId, event, payload }, (response) => {
        if (response?.ok) resolve(response.message);
        else reject(new Error(response?.message || "Could not broadcast workspace activity."));
      });
    });

  return (
    <SocketContext.Provider value={{
      socket,
      workspaces,
      activeWorkspaceId,
      createWorkspace,
      joinWorkspace,
      leaveWorkspace,
      broadcastToWorkspace,
      activity,
      addActivity,
      notifications,
      setNotifications,
    }}>
      {children}
    </SocketContext.Provider>
  );
}