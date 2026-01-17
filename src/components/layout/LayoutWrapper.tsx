"use client";

import { usePathname } from "next/navigation";
import { PublicHeader } from "./PublicHeader";
import { Header } from "./Header";
import { Footer } from "./Footer";
import styles from "./LayoutWrapper.module.css";

const PUBLIC_PAGES = ["/", "/about", "/contact", "/authentication"];

export const LayoutWrapper = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  const isPublicPage = PUBLIC_PAGES.includes(pathname);

  return (
    <div className={styles.wrapper}>
      {isPublicPage ? <PublicHeader /> : <Header />}
      <main className={styles.main}>{children}</main>
      <Footer />
    </div>
  );
};
