import Head from "next/head";
import RegionMap from "@/app/reactedge/widgets/RegionMap";
import styles from "@/styles/reactedge/regionmap.module.css";

// A standalone document keeps RegionMap's Google loader independent of Google Reviews.
export default function DeliveryMap() {
  return (
    <main className={styles.map}>
      <Head>
        <title>Bristol delivery area | Poppy &amp; Fern</title>
        <meta name="robots" content="noindex" />
      </Head>
      <RegionMap />
    </main>
  );
}
