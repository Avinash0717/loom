
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
    Boxes,
    Package,
    Plus,
    Search,
    Tags,
    X,
    Layers3,
} from "lucide-react";

import type { ToolProps } from "../../tools";
import { useCanvas } from "../../components/canvas/CanvasContext";
import { deleteCanvasTool } from "../../services/canvasApi";
import { api } from "../../services/api";

import type {
    InventoryCategory,
    InventoryCategoryRequest,
    InventoryItem,
    InventoryItemRequest,
} from "../../types/canvasTool";

import {
    ToolFrame,
    ToolHeader,
    ToolBody,
    ToolButton,
    ToolInput,
    ToolTextarea,
    ToolSelect,
    ToolStat,
    ToolEmpty,
    ToolSectionTitle,
    ToolPanel,
    ToolDivider,
} from "../../ToolUI";

export default function Inventory({ canvasId, canvasToolId }: ToolProps) {
    const { refreshCanvasTools } = useCanvas();

    const [items, setItems] = useState<InventoryItem[]>([]);
    const [categories, setCategories] = useState<InventoryCategory[]>([]);

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [categoryId, setCategoryId] = useState("");
    const [quantity, setQuantity] = useState("1");
    const [unit, setUnit] = useState("pcs");

    const [newCategoryName, setNewCategoryName] = useState("");
    const [editingItemId, setEditingItemId] = useState<number | null>(null);

    const [search, setSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("all");
    const [itemFormOpen, setItemFormOpen] = useState(false);
    const [categoryFormOpen, setCategoryFormOpen] = useState(false);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [creatingCategory, setCreatingCategory] = useState(false);
    const [deletingCategoryId, setDeletingCategoryId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState(false);

    const inventoryUrl = `/canvas/${canvasId}/tools/${canvasToolId}/inventory`;
    const categoriesUrl = `${inventoryUrl}/categories`;

    async function loadItems() {
        try {
            setItems(await api.get<InventoryItem[]>(inventoryUrl));
        } catch (error) {
            console.error("Failed to load inventory:", error);
        }
    }

    async function loadCategories() {
        try {
            setCategories(await api.get<InventoryCategory[]>(categoriesUrl));
        } catch (error) {
            console.error("Failed to load inventory categories:", error);
        }
    }

    async function loadInventoryData() {
        try {
            setLoading(true);
            await Promise.all([loadItems(), loadCategories()]);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        void loadInventoryData();
    }, [canvasId, canvasToolId]);

    const visibleItems = useMemo(() => {
        const query = search.trim().toLowerCase();

        return items.filter((item) => {
            const matchesSearch =
                !query ||
                item.name.toLowerCase().includes(query) ||
                (item.description ?? "").toLowerCase().includes(query);

            const matchesCategory =
                selectedCategory === "all" ||
                (selectedCategory === "uncategorised"
                    ? item.category_id === null
                    : item.category_id === Number(selectedCategory));

            return matchesSearch && matchesCategory;
        });
    }, [items, search, selectedCategory]);

    const totalQuantity = items.reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0
    );

    function resetItemForm() {
        setName("");
        setDescription("");
        setCategoryId("");
        setQuantity("1");
        setUnit("pcs");
        setEditingItemId(null);
        setItemFormOpen(false);
    }

    function openNewItem() {
        resetItemForm();
        setItemFormOpen(true);
    }

    function handleEdit(item: InventoryItem) {
        setEditingItemId(item.id);
        setName(item.name);
        setDescription(item.description ?? "");
        setCategoryId(item.category_id !== null ? String(item.category_id) : "");
        setQuantity(String(item.quantity));
        setUnit(item.unit);
        setItemFormOpen(true);
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const parsedQuantity = Number(quantity);

        if (!name.trim() || !Number.isFinite(parsedQuantity) || parsedQuantity < 0) {
            return;
        }

        const data: InventoryItemRequest = {
            name: name.trim(),
            description: description.trim() || null,
            category_id: categoryId ? Number(categoryId) : null,
            quantity: parsedQuantity,
            unit: unit.trim() || "pcs",
        };

        try {
            setSaving(true);

            if (editingItemId !== null) {
                await api.patch(`${inventoryUrl}/${editingItemId}`, data);
            } else {
                await api.post(inventoryUrl, data);
            }

            resetItemForm();
            await loadItems();
        } catch (error) {
            console.error("Failed to save inventory item:", error);
        } finally {
            setSaving(false);
        }
    }

    async function handleDeleteItem(itemId: number) {
        if (!window.confirm("Delete this inventory item?")) return;

        try {
            await api.delete(`${inventoryUrl}/${itemId}`);
            await loadItems();
        } catch (error) {
            console.error("Failed to delete inventory item:", error);
        }
    }

    async function handleCreateCategory(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const trimmedName = newCategoryName.trim();
        if (!trimmedName) return;

        const data: InventoryCategoryRequest = { name: trimmedName };

        try {
            setCreatingCategory(true);

            const createdCategory = await api.post<InventoryCategory>(
                categoriesUrl,
                data
            );

            setCategories((previous) => [...previous, createdCategory]);
            setCategoryId(String(createdCategory.id));
            setNewCategoryName("");
            setCategoryFormOpen(false);
        } catch (error) {
            console.error("Failed to create inventory category:", error);
        } finally {
            setCreatingCategory(false);
        }
    }

    async function handleDeleteCategory(categoryIdToDelete: number) {
        if (!window.confirm("Delete this category?")) return;

        try {
            setDeletingCategoryId(categoryIdToDelete);

            await api.delete(`${categoriesUrl}/${categoryIdToDelete}`);

            setCategories((previous) =>
                previous.filter((category) => category.id !== categoryIdToDelete)
            );

            if (selectedCategory === String(categoryIdToDelete)) {
                setSelectedCategory("all");
            }

            if (categoryId === String(categoryIdToDelete)) {
                setCategoryId("");
            }

            await loadItems();
        } catch (error) {
            console.error("Failed to delete inventory category:", error);
        } finally {
            setDeletingCategoryId(null);
        }
    }

    async function handleDeleteTool() {
        if (!window.confirm("Remove this Inventory tool from the canvas?")) return;

        try {
            setDeleting(true);
            await deleteCanvasTool(canvasId, canvasToolId);
            await refreshCanvasTools();
        } catch (error) {
            console.error("Failed to delete Inventory tool:", error);
        } finally {
            setDeleting(false);
        }
    }

    function getCategoryName(id: number | null) {
        if (id === null) return "Uncategorised";
        return categories.find((category) => category.id === id)?.name ?? "Uncategorised";
    }

    return (
        <ToolFrame>
            <ToolHeader
                title="Inventory"
                description="Keep track of your items and stock."
                icon={<Boxes size={19} />}
                onDelete={handleDeleteTool}
                deleting={deleting}
            />

            <ToolBody>
                <div className="grid grid-cols-2 gap-2">
                    <ToolStat label="Stock items" value={items.length} icon={<Package size={13} />} />
                    <ToolStat label="Categories" value={categories.length} icon={<Tags size={13} />} />
                </div>

                <ToolPanel className="flex items-center justify-between gap-3">
                    <div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">Combined quantity</p>
                        <p className="mt-1 text-lg font-semibold tabular-nums">{totalQuantity.toLocaleString()}</p>
                    </div>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
                        <Layers3 size={17} />
                    </div>
                </ToolPanel>

                {itemFormOpen ? (
                    <ToolPanel>
                        <div className="mb-3 flex items-center justify-between">
                            <h3 className="text-xs font-semibold">
                                {editingItemId !== null ? "Edit item" : "Add inventory item"}
                            </h3>
                            <button type="button" onClick={resetItemForm} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">
                                <X size={16} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-3">
                            <ToolInput
                                label="Item name"
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                placeholder="e.g. Notebook"
                                maxLength={255}
                                required
                                autoFocus
                            />

                            <ToolTextarea
                                label="Description"
                                value={description}
                                onChange={(event) => setDescription(event.target.value)}
                                placeholder="Optional item details..."
                                rows={2}
                            />

                            <ToolSelect
                                label="Category"
                                value={categoryId}
                                onChange={(event) => setCategoryId(event.target.value)}
                            >
                                <option value="">No category</option>
                                {categories.map((category) => (
                                    <option key={category.id} value={category.id}>
                                        {category.name}
                                    </option>
                                ))}
                            </ToolSelect>

                            <div className="grid grid-cols-2 gap-2">
                                <ToolInput
                                    label="Quantity"
                                    type="number"
                                    min="0"
                                    step="any"
                                    value={quantity}
                                    onChange={(event) => setQuantity(event.target.value)}
                                    required
                                />
                                <ToolInput
                                    label="Unit"
                                    value={unit}
                                    onChange={(event) => setUnit(event.target.value)}
                                    placeholder="pcs, kg, litres"
                                    required
                                />
                            </div>

                            <div className="flex justify-end gap-2">
                                <ToolButton onClick={resetItemForm}>Cancel</ToolButton>
                                <ToolButton type="submit" variant="primary" disabled={saving || !name.trim()}>
                                    {saving ? "Saving..." : editingItemId !== null ? "Save changes" : "Add item"}
                                </ToolButton>
                            </div>
                        </form>
                    </ToolPanel>
                ) : (
                    <ToolButton variant="primary" className="w-full" onClick={openNewItem}>
                        <Plus size={15} /> Add inventory item
                    </ToolButton>
                )}

                <ToolDivider />

                <section className="space-y-3">
                    <ToolSectionTitle>
                        Stock items
                        <span className="font-normal text-slate-400">{visibleItems.length} shown</span>
                    </ToolSectionTitle>

                    <div className="relative">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search inventory..."
                            className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-xs outline-none focus:border-violet-400 dark:border-white/10 dark:bg-[#11101d]"
                        />
                    </div>

                    <ToolSelect
                        aria-label="Filter by category"
                        value={selectedCategory}
                        onChange={(event) => setSelectedCategory(event.target.value)}
                    >
                        <option value="all">All categories</option>
                        <option value="uncategorised">Uncategorised</option>
                        {categories.map((category) => (
                            <option key={category.id} value={category.id}>
                                {category.name}
                            </option>
                        ))}
                    </ToolSelect>

                    {loading ? (
                        <p className="py-6 text-center text-xs text-slate-400">Loading inventory...</p>
                    ) : visibleItems.length === 0 ? (
                        <ToolEmpty
                            icon={<Package size={20} />}
                            title={search ? "No matching items" : "No inventory items"}
                            description={search ? "Try another search or category." : "Add your first item to start tracking stock."}
                        />
                    ) : (
                        <div className="max-h-[330px] space-y-2 overflow-y-auto pr-1">
                            {visibleItems.map((item) => (
                                <article
                                    key={item.id}
                                    className="group rounded-xl border border-slate-200 bg-white p-3 transition hover:border-violet-200 dark:border-white/10 dark:bg-[#11101d] dark:hover:border-violet-400/30"
                                >
                                    <div className="flex items-center gap-2">
                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300">
                                            <Package size={16} />
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <p className="break-words text-xs font-semibold">{item.name}</p>
                                            <p className="mt-0.5 truncate text-[10px] text-slate-500 dark:text-slate-400">
                                                {getCategoryName(item.category_id)}
                                            </p>
                                        </div>

                                        <div className="text-right">
                                            <p className="text-sm font-semibold tabular-nums">{item.quantity}</p>
                                            <p className="text-[9px] text-slate-400">{item.unit}</p>
                                        </div>

                                        <div className="flex shrink-0 gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                                            <button type="button" onClick={() => handleEdit(item)} className="rounded-md px-1.5 py-1 text-[10px] text-violet-600 hover:bg-violet-50 dark:text-violet-300 dark:hover:bg-violet-500/10">
                                                Edit
                                            </button>
                                            <button type="button" onClick={() => handleDeleteItem(item.id)} title="Delete item" className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10">
                                                <X size={14} />
                                            </button>
                                        </div>
                                    </div>

                                    {item.description && (
                                        <p className="mt-2 whitespace-pre-wrap break-words text-[10px] text-slate-500 dark:text-slate-400">
                                            {item.description}
                                        </p>
                                    )}
                                </article>
                            ))}
                        </div>
                    )}
                </section>

                <ToolDivider />

                <section className="space-y-3">
                    <div className="flex items-center justify-between">
                        <ToolSectionTitle>
                            Categories
                        </ToolSectionTitle>
                        <ToolButton
                            variant="ghost"
                            className="px-2 py-1.5"
                            onClick={() => setCategoryFormOpen((open) => !open)}
                        >
                            <Plus size={13} /> Add
                        </ToolButton>
                    </div>

                    {categoryFormOpen && (
                        <ToolPanel>
                            <form onSubmit={handleCreateCategory} className="flex gap-2">
                                <input
                                    value={newCategoryName}
                                    onChange={(event) => setNewCategoryName(event.target.value)}
                                    placeholder="Category name"
                                    maxLength={100}
                                    required
                                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-violet-400 dark:border-white/10 dark:bg-[#11101d]"
                                />
                                <ToolButton type="submit" variant="primary" disabled={creatingCategory || !newCategoryName.trim()}>
                                    {creatingCategory ? "..." : "Save"}
                                </ToolButton>
                            </form>
                        </ToolPanel>
                    )}

                    {categories.length === 0 ? (
                        <p className="text-[11px] text-slate-400">No categories created yet.</p>
                    ) : (
                        <div className="flex flex-wrap gap-2">
                            {categories.map((category) => (
                                <div
                                    key={category.id}
                                    className="inline-flex max-w-full items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 py-1 pl-2.5 pr-1 dark:border-white/10 dark:bg-white/5"
                                >
                                    <span className="max-w-[150px] truncate text-[10px] font-medium">
                                        {category.name}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteCategory(category.id)}
                                        disabled={deletingCategoryId === category.id}
                                        title={`Delete ${category.name}`}
                                        className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40 dark:hover:bg-red-500/10"
                                    >
                                        <X size={12} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </ToolBody>
        </ToolFrame>
    );
}
