"use client";

import { Toaster as ChakraToaster, Portal, Stack, Toast, createToaster } from "@chakra-ui/react";

/**
 * Short messages at the bottom of the screen (spec 5.2), for example "deleted" with an
 * "undo" button. Raised above the phone's bottom navigation bar.
 */
export const toaster = createToaster({
  placement: "bottom",
  pauseOnPageIdle: true,
  max: 3,
  // Above the bottom navigation and the iPhone's home indicator under it, and clear of a
  // notch on either side when the phone is held sideways.
  offsets: {
    top: "1rem",
    left: "calc(1rem + env(safe-area-inset-left))",
    right: "calc(1rem + env(safe-area-inset-right))",
    bottom: "calc(5rem + env(safe-area-inset-bottom))",
  },
});

export function Toaster({ closeLabel }: { closeLabel: string }) {
  return (
    <Portal>
      <ChakraToaster toaster={toaster} insetInline={{ mdDown: "4" }}>
        {(toast) => (
          <Toast.Root
            width={{ md: "md" }}
            alignItems="center"
            // Thin on phones: the buttons are 44px high already, so little room around them.
            py={{ base: "1.5", md: "4" }}
            pe={{ base: "1.5", md: "6" }}
            // Chakra's success green (green.600) is 3.3:1 with white text; green.700 is 5:1.
            css={{ "&[data-type=success]": { bg: "green.700" } }}
          >
            <Toast.Indicator />
            <Stack gap="1" flex="1" maxWidth="100%">
              {toast.title && <Toast.Title>{toast.title}</Toast.Title>}
              {toast.description && <Toast.Description>{toast.description}</Toast.Description>}
            </Stack>
            {/* At least 44px high, to tap on a phone (spec 5.2). */}
            {toast.action && (
              <Toast.ActionTrigger minH="11" px="4" fontSize="md">
                {toast.action.label}
              </Toast.ActionTrigger>
            )}
            {toast.closable && (
              <Toast.CloseTrigger minW="11" minH="11" aria-label={closeLabel} position="static" />
            )}
          </Toast.Root>
        )}
      </ChakraToaster>
    </Portal>
  );
}
