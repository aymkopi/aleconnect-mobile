import { isExcludedConsumerCategory, type ComplaintMeta } from "./data.ts";

export function filterComplaintOptions(meta: ComplaintMeta, query: string, categoryId?: string) {
  const allowedCategories = meta.categories.filter(category => !isExcludedConsumerCategory(category.title));
  const allowedIds = new Set(allowedCategories.map(category => category.id));
  const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const matches = (...values: (string | null | undefined)[]) => {
    const text = values.join(" ").toLocaleLowerCase();
    return terms.every(term => text.includes(term));
  };
  const types = meta.types.filter(type => {
    if (!allowedIds.has(type.categoryId)) return false;
    const category = allowedCategories.find(item => item.id === type.categoryId);
    return (!categoryId || type.categoryId === categoryId) &&
      matches(type.title, type.description, category?.title, category?.description);
  });
  return {
    types,
    categories: allowedCategories.filter(category =>
      matches(category.title, category.description) || types.some(type => type.categoryId === category.id)),
  };
}
