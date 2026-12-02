interface BrandLogoProps {
  variant?: "dark" | "light";
  size?: "sm" | "md";
}

export function BrandLogo({ variant = "dark", size = "md" }: BrandLogoProps) {
  const textColor = variant === "dark" ? "text-[#F8FAFC]" : "text-[#0B1728]";
  const iconSize = size === "sm" ? "w-7 h-7" : "w-8 h-8";

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconSize} shrink-0`}
        aria-hidden="true"
      >
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="9"
          fill="#0B1728"
          stroke="#287BFF"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <path
          d="M6.5 22C9.5 22 10.8 11.5 14 11.5C17.2 11.5 18 28.5 21.2 28.5C24.4 28.5 25.4 14 28.5 14C31.3 14 32.3 22 34.5 22"
          stroke="url(#matlabExpertLogoGrad)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="14" cy="11.5" r="2" fill="#21D4FD" />
        <circle cx="21.2" cy="28.5" r="2" fill="#287BFF" />
        <circle cx="28.5" cy="14" r="2" fill="#8B9FFF" />
        <defs>
          <linearGradient
            id="matlabExpertLogoGrad"
            x1="6.5"
            y1="20"
            x2="34.5"
            y2="20"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#21D4FD" />
            <stop offset="0.52" stopColor="#287BFF" />
            <stop offset="1" stopColor="#8B9FFF" />
          </linearGradient>
        </defs>
      </svg>
      <span
        className={`font-display font-bold tracking-tight text-lg ${textColor}`}
      >
        MATLAB <span className="text-[#287BFF]">Expert</span>
      </span>
    </span>
  );
}
