import type { ComponentPropsWithoutRef } from "react";
import Image from "next/image";
import Link from "next/link";

type MdxComponents = Record<
  string,
  React.ComponentType<Record<string, unknown>>
>;

function H1(props: ComponentPropsWithoutRef<"h1">) {
  return (
    <h1
      className="mt-10 mb-4 text-3xl font-semibold tracking-tight sm:text-4xl"
      {...props}
    />
  );
}

function H2(props: ComponentPropsWithoutRef<"h2">) {
  return (
    <h2
      className="mt-10 mb-4 text-2xl font-semibold tracking-tight scroll-mt-20"
      {...props}
    />
  );
}

function H3(props: ComponentPropsWithoutRef<"h3">) {
  return (
    <h3
      className="mt-8 mb-3 text-xl font-semibold tracking-tight scroll-mt-20"
      {...props}
    />
  );
}

function P(props: ComponentPropsWithoutRef<"p">) {
  return <p className="mb-4 leading-relaxed text-muted-foreground" {...props} />;
}

function A({ href, children, ...props }: ComponentPropsWithoutRef<"a">) {
  const isExternal = href?.startsWith("http");
  if (isExternal) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-primary underline underline-offset-4 hover:text-primary/80"
        {...props}
      >
        {children}
      </a>
    );
  }
  return (
    <Link
      href={href || "#"}
      className="font-medium text-primary underline underline-offset-4 hover:text-primary/80"
    >
      {children}
    </Link>
  );
}

function Ul(props: ComponentPropsWithoutRef<"ul">) {
  return (
    <ul
      className="mb-4 ml-6 list-disc space-y-2 text-muted-foreground"
      {...props}
    />
  );
}

function Ol(props: ComponentPropsWithoutRef<"ol">) {
  return (
    <ol
      className="mb-4 ml-6 list-decimal space-y-2 text-muted-foreground"
      {...props}
    />
  );
}

function Li(props: ComponentPropsWithoutRef<"li">) {
  return <li className="leading-relaxed" {...props} />;
}

function Blockquote(props: ComponentPropsWithoutRef<"blockquote">) {
  return (
    <blockquote
      className="mb-4 border-l-2 border-primary/40 pl-4 italic text-muted-foreground"
      {...props}
    />
  );
}

function Code(props: ComponentPropsWithoutRef<"code">) {
  return (
    <code
      className="rounded bg-muted px-1.5 py-0.5 text-sm font-mono"
      {...props}
    />
  );
}

function Pre(props: ComponentPropsWithoutRef<"pre">) {
  return (
    <pre
      className="mb-4 overflow-x-auto rounded-lg border border-border bg-muted p-4 text-sm"
      {...props}
    />
  );
}

function Hr() {
  return <hr className="my-8 border-border" />;
}

function Table(props: ComponentPropsWithoutRef<"table">) {
  return (
    <div className="mb-4 overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm border-collapse" {...props} />
    </div>
  );
}

function Thead(props: ComponentPropsWithoutRef<"thead">) {
  return <thead className="bg-muted" {...props} />;
}

function Tbody(props: ComponentPropsWithoutRef<"tbody">) {
  return <tbody {...props} />;
}

function Tr(props: ComponentPropsWithoutRef<"tr">) {
  return <tr className="border-b border-border last:border-b-0" {...props} />;
}

function Th(props: ComponentPropsWithoutRef<"th">) {
  return (
    <th
      className="px-4 py-2 text-left font-semibold"
      {...props}
    />
  );
}

function Td(props: ComponentPropsWithoutRef<"td">) {
  return (
    <td
      className="px-4 py-2 text-muted-foreground"
      {...props}
    />
  );
}

function Img({
  src,
  alt,
}: {
  src?: string;
  alt?: string;
}) {
  return (
    <Image
      src={src || ""}
      alt={alt || ""}
      width={1200}
      height={630}
      className="mb-4 rounded-lg border border-border"
    />
  );
}

function Strong(props: ComponentPropsWithoutRef<"strong">) {
  return <strong className="font-semibold text-foreground" {...props} />;
}

export const blogMdxComponents: MdxComponents = {
  h1: H1,
  h2: H2,
  h3: H3,
  p: P,
  a: A,
  ul: Ul,
  ol: Ol,
  li: Li,
  blockquote: Blockquote,
  code: Code,
  pre: Pre,
  hr: Hr,
  table: Table,
  thead: Thead,
  tbody: Tbody,
  tr: Tr,
  th: Th,
  td: Td,
  img: Img,
  strong: Strong,
};
