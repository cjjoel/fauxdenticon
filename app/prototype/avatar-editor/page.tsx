import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Prototype } from "./prototype";
import "./prototype.css";

export const metadata = { title: "PROTOTYPE: avatar editor" };

export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense>
      <Prototype />
    </Suspense>
  );
}
