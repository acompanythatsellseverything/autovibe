'use client';

import Link, { LinkProps } from 'next/link';
import React from 'react';
import { useI18n } from '@/lib/i18n/context';
import { localizedPath } from '@/lib/i18n/locales';

type Props = Omit<LinkProps, 'href'> & {
  /** Address of a page without its language, for example /compra. */
  href: string;
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  title?: string;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
  target?: string;
  rel?: string;
};

/** Link to a page of the site in the language of the current page. */
export default function LocalizedLink({ href, ...rest }: Props) {
  const { locale } = useI18n();
  return <Link href={localizedPath(href, locale)} {...rest} />;
}
