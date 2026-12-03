import Image from "next/image";
import Link from "next/link";

type BrandLogoProps = {
  className?: string;
  iconSize?: number;
  textClassName?: string;
};

export function BrandLogo({
  className = "",
  iconSize = 40,
  textClassName = "text-xl text-[#17231d]",
}: BrandLogoProps) {
  return (
    <Link href="/" aria-label="MessMate home" className={`inline-flex items-center gap-2.5 font-bold ${className}`}>
      <Image
        src="/messmate-mark.svg"
        alt=""
        width={iconSize}
        height={iconSize}
        priority
      />
      <span className={textClassName}>
        Mess<span className="text-[#16865a]">Mate</span>
      </span>
    </Link>
  );
}
