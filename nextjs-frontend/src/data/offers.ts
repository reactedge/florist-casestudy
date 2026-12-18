import banner from "@/app/reactedge/contracts/banner/home.json";

export const offers = banner.data.slides.map(({ image, jsx }) => ({
  name: `${jsx.heading} ${jsx.emphasis}`,
  image: image.src,
  alt: image.alt,
}));
