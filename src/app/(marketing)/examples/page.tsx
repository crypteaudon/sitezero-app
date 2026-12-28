import { permanentRedirect } from "next/navigation";

/** The full gallery is no longer public; the homepage shows one sample per trade. */
export default function ExamplesPage() {
  permanentRedirect("/#examples");
}
