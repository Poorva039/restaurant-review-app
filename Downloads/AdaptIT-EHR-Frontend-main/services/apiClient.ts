import axios from "axios";

export const apiClient = axios.create({
  baseURL: "https://dummyjson.com",
  timeout: 15000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});
