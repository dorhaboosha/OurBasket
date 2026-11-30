"use client";

import {
  Alert,
  Button,
  CloseButton,
  Dialog,
  Field,
  HStack,
  Input,
  NativeSelect,
  Portal,
} from "@chakra-ui/react";
import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import type { ListCategory, ListProduct } from "@/modules/list/snapshot";
import type { ProductField } from "@/modules/products/validation";
import {
  type ListActionResult,
  addProductAction,
  deleteProductAction,
  updateProductAction,
} from "../list-actions";

type Props = {
  /** The product being edited; none for a new one. Always the latest loaded version. */
  product?: ListProduct;
  /** The product was deleted (or bought) on the other phone while being edited. */
  gone?: boolean;
  categories: ListCategory[];
  onClose: () => void;
  /** Every answer from the server: the list screen shows its list and message. */
  onResult: (result: ListActionResult) => void;
};

/**
 * Adds a product (spec 8.1) or edits one (8.3): name, quantity and category. With no
 * category, a new product goes to General. Editing also offers delete. If the product is
 * deleted meanwhile, the form stays open with what was typed, and says so.
 */
export function ProductFormDialog({ product, gone = false, categories, onClose, onResult }: Props) {
  const t = useTranslations();
  const nameRef = useRef<HTMLInputElement>(null);
  const general = categories.find((category) => category.isSystem);
  // No set quantity shows as an empty field.
  const asText = (value: number | null | undefined) => (value == null ? "" : String(value));
  const initial = {
    name: product?.name ?? "",
    // Optional: a new product starts with none (bought by the deal, for example).
    quantity: asText(product?.quantity),
    // A new product starts in General (spec 8.1: no choice means General).
    categoryId: product?.categoryId ?? general?.id ?? "",
  };
  const [name, setName] = useState(initial.name);
  const [quantity, setQuantity] = useState(initial.quantity);
  const [categoryId, setCategoryId] = useState(initial.categoryId);
  // When the product changes under the form (someone else saved it, and a refused save
  // reloaded it), a field the user hasn't touched takes the new value (as for categories).
  const [base, setBase] = useState({ ...initial, version: product?.version });
  if (product && product.version !== base.version) {
    const latest = {
      name: product.name,
      quantity: asText(product.quantity),
      categoryId: product.categoryId,
    };
    if (name === base.name) setName(latest.name);
    if (quantity === base.quantity) setQuantity(latest.quantity);
    if (categoryId === base.categoryId) setCategoryId(latest.categoryId);
    setBase({ ...latest, version: product.version });
  }
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<ProductField, string>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<"save" | "delete" | null>(null);

  async function run(kind: "save" | "delete", action: () => Promise<ListActionResult>) {
    setPending(kind);
    setMessage(null);
    try {
      const result = await action();
      onResult(result);
      if (result.ok) {
        onClose();
        return;
      }
      // Deleted meanwhile: the list no longer has it, and the form says so (`gone`).
      if (result.reason === "notFound") return;
      setFieldErrors(
        result.fieldErrors ?? (result.reason === "nameTaken" ? { name: result.message } : {}),
      );
      if (result.fieldErrors?.name || result.reason === "nameTaken") nameRef.current?.focus();
      if (!result.fieldErrors && result.reason !== "nameTaken") setMessage(result.message);
    } catch {
      setMessage(t("home.generic"));
    } finally {
      setPending(null);
    }
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    // Obvious mistakes are shown at once, without a request (and without "saving...").
    // The server checks everything again.
    const errors: Partial<Record<ProductField, string>> = {};
    if (!name.trim()) errors.name = t("productErrors.nameRequired");
    // Empty is fine (no set quantity); anything typed must be a whole number, 1 to 999.
    const noQuantity = quantity.trim() === "";
    const typed = /^\s*\d{1,3}\s*$/.test(quantity) ? Number(quantity) : NaN;
    if (!noQuantity && !(typed >= 1)) {
      errors.quantity = t("productErrors.quantityInvalid", { maxQuantity: 999 });
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      if (errors.name) nameRef.current?.focus();
      return;
    }
    const input = {
      name,
      quantity: noQuantity ? null : typed,
      categoryId: categoryId || null,
    };
    void run("save", () =>
      product ? updateProductAction(product.id, product.version, input) : addProductAction(input),
    );
  }

  function clearError(field: ProductField) {
    if (!fieldErrors[field]) return;
    setFieldErrors((errors) => {
      const rest = { ...errors };
      delete rest[field];
      return rest;
    });
  }

  return (
    <Dialog.Root
      open
      // Not dismissed while a request is pending: its answer belongs to this dialog.
      onOpenChange={(details) => !details.open && !pending && onClose()}
      closeOnEscape={!pending}
      closeOnInteractOutside={!pending}
      initialFocusEl={() => nameRef.current}
      // As tall as the form, on phones too: a full-screen form left the buttons far below
      // the fields.
      size="md"
      placement="center"
      scrollBehavior="inside"
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content asChild mx="4">
            <form onSubmit={save} noValidate>
              <Dialog.Header>
                <Dialog.Title>
                  {t(product ? "productForm.editTitle" : "productForm.createTitle")}
                </Dialog.Title>
              </Dialog.Header>
              <Dialog.Body display="flex" flexDirection="column" gap="5">
                {(gone || message) && (
                  <Alert.Root status="warning" data-testid="product-form-message">
                    <Alert.Indicator />
                    <Alert.Title>{gone ? t("productErrors.notFound") : message}</Alert.Title>
                  </Alert.Root>
                )}

                <Field.Root invalid={!!fieldErrors.name}>
                  <Field.Label>{t("productForm.name")}</Field.Label>
                  <Input
                    ref={nameRef}
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      clearError("name");
                    }}
                    maxLength={60}
                    autoComplete="off"
                    size="lg"
                  />
                  <Field.ErrorText>{fieldErrors.name}</Field.ErrorText>
                </Field.Root>

                <Field.Root invalid={!!fieldErrors.quantity}>
                  <Field.Label>{t("productForm.quantity")}</Field.Label>
                  <Input
                    value={quantity}
                    onChange={(event) => {
                      setQuantity(event.target.value);
                      clearError("quantity");
                    }}
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={4}
                    w="24"
                    size="lg"
                  />
                  <Field.HelperText>{t("productForm.quantityHelp")}</Field.HelperText>
                  <Field.ErrorText>{fieldErrors.quantity}</Field.ErrorText>
                </Field.Root>

                <Field.Root>
                  <Field.Label>{t("productForm.category")}</Field.Label>
                  <NativeSelect.Root size="lg">
                    <NativeSelect.Field
                      value={categoryId}
                      onChange={(event) => setCategoryId(event.target.value)}
                    >
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.icon} {category.name}
                        </option>
                      ))}
                    </NativeSelect.Field>
                    <NativeSelect.Indicator />
                  </NativeSelect.Root>
                </Field.Root>
              </Dialog.Body>
              <Dialog.Footer justifyContent="space-between" flexWrap="wrap" gap="3">
                {product ? (
                  <Button
                    variant="ghost"
                    size="lg"
                    color="fg.error"
                    onClick={() => run("delete", () => deleteProductAction(product.id))}
                    loading={pending === "delete"}
                    loadingText={t("productForm.deleting")}
                    disabled={gone || pending === "save"}
                  >
                    <Trash2 aria-hidden />
                    {t("productForm.delete")}
                  </Button>
                ) : (
                  <span />
                )}
                <HStack gap="3">
                  <Button variant="outline" size="lg" onClick={onClose} disabled={!!pending}>
                    {t("productForm.cancel")}
                  </Button>
                  <Button
                    type="submit"
                    size="lg"
                    loading={pending === "save"}
                    loadingText={t("productForm.saving")}
                    disabled={gone || pending === "delete"}
                    bg="brand"
                    color="white"
                    _hover={{ bg: "brandHover" }}
                  >
                    {t(product ? "productForm.save" : "productForm.create")}
                  </Button>
                </HStack>
              </Dialog.Footer>
              <Dialog.CloseTrigger asChild>
                <CloseButton size="lg" aria-label={t("productForm.close")} disabled={!!pending} />
              </Dialog.CloseTrigger>
            </form>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
