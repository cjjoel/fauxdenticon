"use client";

import { Canvas, ClearButton, Disclaimer, DownloadButton, Picker, type Editor } from "./editor";

export function VariantA(editor: Editor) {
  return (
    <main className="mx-auto flex w-full max-w-[420px] flex-col gap-5 px-4 pt-8 sm:px-0">
      <header className="text-center">
        <h1 className="text-xl font-semibold">Fauxdenticon</h1>
        <p className="text-[var(--muted)]">Draw your own identicon.</p>
      </header>
      <Canvas {...editor} />
      <Picker {...editor} columns="grid-cols-6" />
      <div className="flex gap-2">
        <ClearButton {...editor} />
        <DownloadButton {...editor} className="flex-1" />
      </div>
      <footer className="text-center">
        <Disclaimer />
      </footer>
    </main>
  );
}

export function VariantB(editor: Editor) {
  return (
    <main className="mx-auto w-full max-w-[800px] px-4 pt-8 md:pt-16">
      <h1 className="border-b border-[var(--line)] pb-2 text-2xl font-semibold">Create your identicon</h1>
      <div className="mt-6 grid gap-6 md:grid-cols-[420px_1fr] md:gap-8">
        <Canvas {...editor} />
        <aside className="flex flex-col self-start rounded-md border border-[var(--line)]">
          <section className="p-4">
            <h2 className="mb-3 font-semibold">Color</h2>
            <Picker {...editor} columns="grid-cols-6" />
          </section>
          <section className="flex flex-col gap-2 border-t border-[var(--line)] bg-[var(--panel)] p-4">
            <DownloadButton {...editor} className="w-full" />
            <ClearButton {...editor} className="w-full" />
            <p className="mt-1 text-xs text-[var(--muted)]">420 × 420 PNG, ready to upload as a profile picture.</p>
          </section>
        </aside>
      </div>
      <footer className="mt-8">
        <Disclaimer />
      </footer>
    </main>
  );
}

export function VariantC(editor: Editor) {
  return (
    <div className="flex min-h-[calc(100dvh-5rem)] flex-col">
      <header className="flex items-center gap-2 border-b border-[var(--line)] bg-[var(--panel)] px-4 py-3">
        <h1 className="mr-auto font-semibold">Fauxdenticon</h1>
        <ClearButton {...editor} />
        <DownloadButton {...editor} />
      </header>
      <main className="flex flex-1 items-center justify-center p-4">
        <div className="w-full" style={{ maxWidth: "max(240px, calc(100dvh - 21rem))" }}>
          <Canvas {...editor} />
        </div>
      </main>
      <section aria-label="Color" className="border-t border-[var(--line)] bg-[var(--panel)] px-4 py-3">
        <div className="mx-auto max-w-[720px]">
          <Picker {...editor} columns="grid-cols-6 sm:grid-cols-12" />
          <Disclaimer />
        </div>
      </section>
    </div>
  );
}
