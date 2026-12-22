import { Editor } from "./editor";

export default function Home() {
  return (
    <div className="mx-auto max-w-200 px-4 py-8 md:py-16">
      <main>
        <h1 className="border-b border-line pb-2 text-2xl font-semibold">
          Create your identicon
        </h1>
        <Editor />
      </main>
      <footer className="mt-8 text-xs text-muted">
        Not affiliated with GitHub.
      </footer>
    </div>
  );
}
