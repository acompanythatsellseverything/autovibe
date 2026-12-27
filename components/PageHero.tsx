import Image, { getImageProps } from 'next/image';
import Header from '@/components/Header';
import Link from '@/components/LocalizedLink';

/** From this width on the desktop picture is shown (Tailwind "lg"). */
const DESKTOP = '(min-width: 1024px)';
const PHONE = '(max-width: 1023.98px)';

interface PageHeroProps {
  phonePicture: string;
  desktopPicture: string;
  alt: string;
  position: 'object-top' | 'object-bottom';
}

/** Large picture with the header above it. Each device loads only its own picture, and loads it first. */
export default function PageHero({ phonePicture, desktopPicture, alt, position }: PageHeroProps) {
  const picture = (src: string) => getImageProps({ src, alt, fill: true, sizes: '100vw', loading: 'eager', fetchPriority: 'high' }).props;
  const phone = picture(phonePicture);
  const desktop = picture(desktopPicture);

  return (
    <div className="relative">
      <link rel="preload" as="image" href={phone.src} imageSrcSet={phone.srcSet} imageSizes="100vw" media={PHONE} fetchPriority="high" />
      <link rel="preload" as="image" href={desktop.src} imageSrcSet={desktop.srcSet} imageSizes="100vw" media={DESKTOP} fetchPriority="high" />

      {/* Header - logo only on mobile (not sticky), full header on desktop */}
      <div className="lg:hidden absolute top-0 left-0 right-0 z-10 pointer-events-none">
        <nav className="relative z-10 mx-auto w-full px-4 sm:px-6 lg:px-8 pointer-events-auto">
          <div className="relative flex h-20 sm:h-24 md:h-28 items-center">
            {/* Spacer for burger menu */}
            <div className="w-12 sm:w-14 md:w-16 mr-3"></div>
            {/* Logo - same position as in header */}
            <Link href="/" className="flex h-full items-start flex-shrink-0">
              <Image
                src="/AutoVibeLogo.png"
                alt="AutoVibe Logo"
                width={250}
                height={110}
                className="h-[85%] sm:h-[90%] md:h-[95%] w-auto object-contain"
                priority
              />
            </Link>
          </div>
        </nav>
      </div>
      {/* The picture reaches the top and both sides; its height gets smaller on wider screens */}
      <div className="relative h-[500px] sm:h-[580px] hero-image-container w-full overflow-hidden bg-[#DFDBC8]">
        <picture>
          <source media={DESKTOP} srcSet={desktop.srcSet} sizes="100vw" />
          <img {...phone} alt={alt} className={`object-cover ${position}`} />
        </picture>
      </div>
      {/* Desktop header overlay - full header on desktop */}
      <div className="hidden lg:block lg:absolute lg:inset-0 lg:z-10 pointer-events-none">
        <div className="lg:absolute lg:inset-x-0 lg:top-0 lg:z-10 pointer-events-auto">
          <Header />
        </div>
      </div>
      {/* Mobile burger menu - fixed, rendered by Header component */}
      <Header />
    </div>
  );
}
