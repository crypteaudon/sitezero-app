import { redirect } from "next/navigation";

// The marketing site is the next build. Until then the home page is the generator.
export default function Home() {
  redirect("/start");
}
