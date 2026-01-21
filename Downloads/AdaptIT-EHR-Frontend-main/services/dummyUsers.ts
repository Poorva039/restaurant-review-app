import { apiClient } from "./apiClient";

export type DummyUser = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  age: number;
  gender: string;
  image?: string;
};

export type UsersResponse = {
  users: DummyUser[];
  total: number;
  skip: number;
  limit: number;
};

export async function getDummyUsers() {
  const res = await apiClient.get<UsersResponse>("/users");
  return res.data;
}
