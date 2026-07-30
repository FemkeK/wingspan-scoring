export function BirdIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.3}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2 C15.5 5, 17 10, 17 14 C17 17, 15 19.5, 12 21 C9 19.5, 7 17, 7 14 C7 10, 8.5 5, 12 2 Z" />
      <path d="M12 3v17.5" />
      <path d="M12 7 8.5 9M12 7l3.5 2M12 10 8 12.3M12 10l4 2.3M12 13 8 15.5M12 13l4 2.5M12 16 8.5 18.3M12 16l3.5 2.3" />
    </svg>
  );
}
