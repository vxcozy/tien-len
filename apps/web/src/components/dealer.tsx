import Image from 'next/image';

export function Dealer() {
  return (
    <Image
      className="dealer"
      src="/dealer-harbor.png"
      alt=""
      width={899}
      height={1750}
      loading="eager"
      fetchPriority="high"
      sizes="(min-aspect-ratio: 57/100) 57vh, 100vw"
    />
  );
}

