import type {
  CartLine,
  CartTransformRunInput,
  CartTransformRunResult,
  Operation,
} from "../generated/api";

const NO_CHANGES: CartTransformRunResult = {
  operations: [],
};

export function run(input: CartTransformRunInput): CartTransformRunResult {
  console.log("Cart Transform Run Input:", JSON.stringify(input, null, 2));
  // You can add your custom logic here to modify the cart based on the input.
  // For example, you might want to apply discounts, change quantities, or add/remove items.

  // This example does not make any changes to the cart.
  throw new Error(`"Cart Transform Run Input:", ${JSON.stringify(input, null, 2)}`);
  
  const operations: Operation[] = input.cart.lines.reduce(
    (acc: any, cartLine: CartLine) => {
      const expandOperation = optionallyBuildExpandOperation(cartLine, input);

      if (expandOperation) {
        return [...acc, { lineExpand: expandOperation }];
      }

      return acc;
    },
    []
  );

  return operations.length > 0 ? { operations } : NO_CHANGES;
};

/**
 * @param {RunInput['cart']['lines'][number]} cartLine
 * @param {RunInput} input
 */
function optionallyBuildExpandOperation(
  { id: cartLineId, merchandise, giftWrapAdded, cost},
  { cartTransform: { giftWrapVariantID }, presentmentCurrencyRate }
) {
  const hasGiftWrapMetafields =
    merchandise.__typename === "ProductVariant" &&
    !!merchandise.product.giftWrapCost &&
    !!giftWrapVariantID;
  const shouldAddGiftWrap = giftWrapAdded?.value === "Yes";
  const giftWrapCost = merchandise.__typename === "ProductVariant" &&
    merchandise.product?.giftWrapCost?.value
      ? JSON.parse(merchandise.product.giftWrapCost.value).amount
      : "5.0";

  if (
    merchandise.__typename === "ProductVariant" &&
    hasGiftWrapMetafields &&
    shouldAddGiftWrap
  ) {
    return {
      cartLineId,
      title: `${merchandise.title}`,
      expandedCartItems: [
        {
          merchandiseId: merchandise.id,
          quantity: 1,
          price: {
            adjustment: {
              fixedPricePerUnit: {
                amount: cost.amountPerQuantity.amount,
              },
            },
          },
        },
        {
          merchandiseId: giftWrapVariantID.value,
          quantity: 1,
          price: {
            adjustment: {
              fixedPricePerUnit: {
                amount: (
                  parseFloat(giftWrapCost) *
                  presentmentCurrencyRate
                ).toFixed(1),
              },
            },
          },
        },
      ],
    };
  }

  return null;
}
