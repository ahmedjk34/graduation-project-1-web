"use client";

import { usePathname } from "next/navigation";
import { PublicHeader } from "./PublicHeader";
import { Header } from "./Header";
import { Footer } from "./Footer";
import styles from "./LayoutWrapper.module.css";

const PUBLIC_PAGES = ["/", "/about", "/contact", "/authentication"];
const NO_LAYOUT_PAGES = ["/simulator/digital", "/simulator/electrical"];

export const LayoutWrapper = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  const isPublicPage = PUBLIC_PAGES.includes(pathname);
  const isNoLayoutPage = NO_LAYOUT_PAGES.includes(pathname);

  if (isNoLayoutPage) {
    return <>{children}</>;
  }

  return (
    <div className={styles.wrapper}>
      {isPublicPage ? <PublicHeader /> : <Header />}
      <main className={styles.main}>{children}</main>
      <Footer />
    </div>
  );
};
