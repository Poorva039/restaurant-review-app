// app/index.tsx
import { Redirect } from "expo-router";

export default function Index() {
  // Always start the app at the Login screen
  return <Redirect href="/login" />;
}
