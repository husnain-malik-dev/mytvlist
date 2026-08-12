type ImageSize = "w185" | "w500" | "w780" | "w1280" | "original";

const getImagePath = (
  imagePath?: string,
  fullSize?: boolean,
  requestedSize?: ImageSize,
) => {
  const size = requestedSize || (fullSize ? "original" : "w500");

  return imagePath
    ? `https://image.tmdb.org/t/p/${size}/${imagePath}`
    : "https://links.papareact.com/o8z";
};

export default getImagePath;
