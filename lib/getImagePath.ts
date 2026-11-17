type ImageSize = "w92" | "w185" | "w300" | "w500" | "w780" | "w1280" | "original";

const getImagePath = (
  imagePath?: string,
  fullSize?: boolean,
  requestedSize?: ImageSize,
) => {
  const size = requestedSize || (fullSize ? "original" : "w500");

  // TMDB paths already start with "/"; avoid producing "w500//abc.jpg".
  return imagePath
    ? `https://image.tmdb.org/t/p/${size}/${imagePath.replace(/^\/+/, "")}`
    : "https://links.papareact.com/o8z";
};

export default getImagePath;
