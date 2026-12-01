import { FEATURED_REVIEW } from "@/lib/config/featured-review";

export default function FeaturedReview() {
  if (!FEATURED_REVIEW.confirmed && process.env.NODE_ENV === "production") return null;

  return (
    <figure
      data-reveal
      className="relative mt-10 mb-6 max-w-md rounded-[34px] border border-[color:var(--leaf-card-border)] bg-[color:var(--leaf-card)] p-6 pb-8 shadow-[var(--leaf-card-shadow)]"
      style={{ rotate: "-1deg" }}
    >
      <span aria-hidden className="nb-tape -top-4 left-8 -rotate-3" />
      <p role="img" aria-label="5 out of 5 stars" className="mb-3 text-xl tracking-widest text-leaf-warm">
        &#9733;&#9733;&#9733;&#9733;&#9733;
      </p>
      <blockquote className="font-body text-base md:text-lg text-ink leading-relaxed">
        &ldquo;{FEATURED_REVIEW.quote}&rdquo;
      </blockquote>
      <figcaption className="mt-4 pr-24 font-body text-sm text-leaf-muted">&mdash; {FEATURED_REVIEW.name}</figcaption>
      {/* AI picture, never a customer's photo: the label must stay with it */}
      <span
        className="absolute -bottom-6 -right-2 w-[108px] bg-white p-[6px] pb-1 shadow-[0_10px_22px_-10px_rgba(12,59,51,0.55)]"
        style={{ rotate: "5deg" }}
      >
        <span aria-hidden className="block h-[84px] w-full bg-[url(/images/wall/img-05.jpg)] bg-cover bg-center" />
        <span className="mt-1 block text-center font-utility text-[10px] text-leaf-muted">AI illustration</span>
      </span>
    </figure>
  );
}
