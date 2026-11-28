import { useContext } from "react";
import { MessagesContext } from "../context/MessagesContextObject";

export function useMessages() {
  return useContext(MessagesContext);
}
