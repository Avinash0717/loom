
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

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

export default function Inventory({
    canvasId,
    canvasToolId,
}: ToolProps) {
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

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [creatingCategory, setCreatingCategory] = useState(false);
    const [deletingCategoryId, setDeletingCategoryId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState(false);

    const inventoryUrl =
        `/canvas/${canvasId}/tools/${canvasToolId}/inventory`;

    const categoriesUrl = `${inventoryUrl}/categories`;

    async function loadItems() {
        try {
            setLoading(true);

            const data = await api.get<InventoryItem[]>(inventoryUrl);
            setItems(data);
        } catch (error) {
            console.error("Failed to load inventory:", error);
        } finally {
            setLoading(false);
        }
    }

    async function loadCategories() {
        try {
            const data = await api.get<InventoryCategory[]>(categoriesUrl);
            setCategories(data);
        } catch (error) {
            console.error("Failed to load inventory categories:", error);
        }
    }

    async function loadInventoryData() {
        await Promise.all([loadItems(), loadCategories()]);
    }

    useEffect(() => {
        loadInventoryData();
    }, [canvasId, canvasToolId]);

    function resetForm() {
        setName("");
        setDescription("");
        setCategoryId("");
        setQuantity("1");
        setUnit("pcs");
        setEditingItemId(null);
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const parsedQuantity = Number(quantity);

        if (
            !name.trim() ||
            !Number.isFinite(parsedQuantity) ||
            parsedQuantity < 0
        ) {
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
                await api.patch(
                    `${inventoryUrl}/${editingItemId}`,
                    data
                );
            } else {
                await api.post(inventoryUrl, data);
            }

            resetForm();
            await loadItems();
        } catch (error) {
            console.error("Failed to save inventory item:", error);
        } finally {
            setSaving(false);
        }
    }

    function handleEdit(item: InventoryItem) {
        setEditingItemId(item.id);
        setName(item.name);
        setDescription(item.description ?? "");
        setCategoryId(
            item.category_id !== null ? String(item.category_id) : ""
        );
        setQuantity(String(item.quantity));
        setUnit(item.unit);
    }

    async function handleDeleteItem(itemId: number) {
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

        if (!trimmedName) {
            return;
        }

        const data: InventoryCategoryRequest = {
            name: trimmedName,
        };

        try {
            setCreatingCategory(true);

            const createdCategory = await api.post<InventoryCategory>(
                categoriesUrl,
                data
            );

            setCategories((previous) => [
                ...previous,
                createdCategory,
            ]);

            setCategoryId(String(createdCategory.id));
            setNewCategoryName("");
        } catch (error) {
            console.error("Failed to create inventory category:", error);
        } finally {
            setCreatingCategory(false);
        }
    }

    async function handleDeleteCategory(categoryIdToDelete: number) {
        try {
            setDeletingCategoryId(categoryIdToDelete);

            await api.delete(
                `${categoriesUrl}/${categoryIdToDelete}`
            );

            setCategories((previous) =>
                previous.filter(
                    (category) => category.id !== categoryIdToDelete
                )
            );

            if (categoryId === String(categoryIdToDelete)) {
                setCategoryId("");
            }

            if (
                editingItemId !== null &&
                items.some(
                    (item) =>
                        item.id === editingItemId &&
                        item.category_id === categoryIdToDelete
                )
            ) {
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

    function getCategoryName(categoryId: number | null) {
        if (categoryId === null) {
            return null;
        }

        return categories.find(
            (category) => category.id === categoryId
        )?.name ?? null;
    }

    return (
        <div className="rounded-xl border border-white/10 bg-white/5 p-5 space-y-5">
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Inventory</h2>

                <button
                    type="button"
                    onClick={handleDeleteTool}
                    disabled={deleting}
                    className="rounded-lg border border-red-500/30 px-3 py-1.5 text-sm text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                >
                    {deleting ? "Deleting..." : "Delete Tool"}
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
                <input
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Item name"
                    maxLength={255}
                    required
                    className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 outline-none"
                />

                <textarea
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Description (optional)"
                    rows={3}
                    className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 outline-none"
                />

                <div className="space-y-2">
                    <label className="text-sm text-white/60">
                        Category
                    </label>

                    <select
                        value={categoryId}
                        onChange={(event) => setCategoryId(event.target.value)}
                        className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 outline-none"
                    >
                        <option value="">No category</option>

                        {categories.map((category) => (
                            <option
                                key={category.id}
                                value={category.id}
                            >
                                {category.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                        <label className="text-sm text-white/60">
                            Quantity
                        </label>

                        <input
                            type="number"
                            min="0"
                            step="any"
                            value={quantity}
                            onChange={(event) => setQuantity(event.target.value)}
                            required
                            className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 outline-none"
                        />
                    </div>

                    <div className="space-y-1">
                        <label className="text-sm text-white/60">
                            Unit
                        </label>

                        <input
                            type="text"
                            value={unit}
                            onChange={(event) => setUnit(event.target.value)}
                            placeholder="pcs, kg, litres..."
                            required
                            className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 outline-none"
                        />
                    </div>
                </div>

                <div className="flex gap-2">
                    <button
                        type="submit"
                        disabled={saving || !name.trim()}
                        className="rounded-lg bg-white/10 px-4 py-2 hover:bg-white/20 disabled:opacity-50"
                    >
                        {saving
                            ? "Saving..."
                            : editingItemId !== null
                                ? "Update Item"
                                : "Add Item"}
                    </button>

                    {editingItemId !== null && (
                        <button
                            type="button"
                            onClick={resetForm}
                            className="rounded-lg border border-white/10 px-4 py-2"
                        >
                            Cancel
                        </button>
                    )}
                </div>
            </form>

            <div className="border-t border-white/10 pt-4 space-y-3">
                <h3 className="font-medium">Manage Categories</h3>

                <form
                    onSubmit={handleCreateCategory}
                    className="flex gap-2"
                >
                    <input
                        type="text"
                        value={newCategoryName}
                        onChange={(event) => setNewCategoryName(event.target.value)}
                        placeholder="New category name"
                        maxLength={100}
                        required
                        className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 py-2 outline-none"
                    />

                    <button
                        type="submit"
                        disabled={creatingCategory || !newCategoryName.trim()}
                        className="rounded-lg bg-white/10 px-3 py-2 hover:bg-white/20 disabled:opacity-50"
                    >
                        {creatingCategory ? "Adding..." : "Add"}
                    </button>
                </form>

                {categories.length === 0 ? (
                    <p className="text-sm text-white/50">
                        No categories created yet.
                    </p>
                ) : (
                    <div className="flex flex-wrap gap-2">
                        {categories.map((category) => (
                            <div
                                key={category.id}
                                className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/20 px-3 py-1.5"
                            >
                                <span className="text-sm">
                                    {category.name}
                                </span>

                                <button
                                    type="button"
                                    onClick={() => handleDeleteCategory(category.id)}
                                    disabled={deletingCategoryId === category.id}
                                    className="text-sm text-red-400 hover:text-red-300 disabled:opacity-50"
                                    title={`Delete ${category.name}`}
                                >
                                    {deletingCategoryId === category.id
                                        ? "..."
                                        : "×"}
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="border-t border-white/10 pt-4 space-y-3">
                <h3 className="font-medium">Inventory Items</h3>

                {loading ? (
                    <p className="text-sm text-white/50">
                        Loading inventory...
                    </p>
                ) : items.length === 0 ? (
                    <p className="text-sm text-white/50">
                        No inventory items yet. Add your first item above.
                    </p>
                ) : (
                    items.map((item) => (
                        <div
                            key={item.id}
                            className="rounded-lg border border-white/10 bg-black/20 p-3 space-y-2"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <h4 className="font-medium wrap-break-word">
                                        {item.name}
                                    </h4>

                                    {getCategoryName(item.category_id) && (
                                        <p className="text-xs text-white/50">
                                            {getCategoryName(item.category_id)}
                                        </p>
                                    )}
                                </div>

                                <div className="flex shrink-0 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleEdit(item)}
                                        className="text-sm text-blue-400 hover:text-blue-300"
                                    >
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleDeleteItem(item.id)}
                                        className="text-sm text-red-400 hover:text-red-300"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>

                            {item.description && (
                                <p className="whitespace-pre-wrap text-sm text-white/70">
                                    {item.description}
                                </p>
                            )}

                            <p className="text-sm text-white/60">
                                Quantity: {item.quantity} {item.unit}
                            </p>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
