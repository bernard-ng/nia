export const seo = ({
  title,
  description,
  keywords,
  image,
}: {
  title: string;
  description?: string;
  image?: string;
  keywords?: string;
}) => {
  const tags = [
    { title },
    ...(description ? [{ content: description, name: "description" }] : []),
    ...(keywords ? [{ content: keywords, name: "keywords" }] : []),
    { content: title, name: "twitter:title" },
    { content: description, name: "twitter:description" },
    { content: "website", property: "og:type" },
    { content: title, property: "og:title" },
    { content: description, property: "og:description" },
    ...(image
      ? [
          { content: image, name: "twitter:image" },
          { content: "summary_large_image", name: "twitter:card" },
          { content: image, property: "og:image" },
        ]
      : []),
  ];

  return tags;
};
