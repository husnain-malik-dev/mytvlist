/**
 * Clerk appearance that follows the site's light/dark theme.
 *
 * Clerk's colour *variables* must be concrete colours, so only the brand
 * yellow (identical in both themes) is set there. Surface and text colours
 * come from Tailwind classes bound to the theme tokens in app/globals.css,
 * which switch automatically with the `.dark` class from next-themes.
 */
export const clerkAppearance = {
  variables: {
    colorPrimary: "#eab308",
    colorTextOnPrimaryBackground: "#171a26",
    colorDanger: "#e5484d",
    colorSuccess: "#30a46c",
    fontFamily: "var(--font-inter), sans-serif",
    fontFamilyButtons: "var(--font-inter), sans-serif",
    borderRadius: "0.75rem",
  },
  elements: {
    card: "bg-card text-card-foreground border border-border shadow-2xl",
    modalContent: "bg-card",
    headerTitle: "text-foreground",
    headerSubtitle: "text-muted-foreground",
    formFieldLabel: "text-foreground",
    formFieldInput: "bg-secondary border-border text-foreground",
    formButtonPrimary: "bg-primary text-primary-foreground hover:bg-primary/90",
    socialButtonsBlockButton: "bg-secondary border-border text-foreground hover:bg-secondary/80",
    socialButtonsBlockButtonText: "text-foreground",
    dividerLine: "bg-border",
    dividerText: "text-muted-foreground",
    footer: "bg-card",
    footerActionText: "text-muted-foreground",
    footerActionLink: "text-primary hover:text-primary/80",
    identityPreviewText: "text-foreground",
    identityPreviewEditButton: "text-primary hover:text-primary/80",
    otpCodeFieldInput: "bg-secondary border-border text-foreground",
    userButtonPopoverCard: "bg-card border border-border shadow-2xl",
    userButtonPopoverMain: "bg-card",
    userButtonPopoverActionButton: "text-foreground hover:bg-secondary",
    userButtonPopoverActionButtonIconBox: "text-muted-foreground",
    userButtonPopoverActionButtonIcon: "text-muted-foreground",
    userButtonPopoverFooter: "bg-background border-t border-border",
    userButtonPopoverFooterPagesLink: "text-primary hover:text-primary/80",
    userPreviewMainIdentifier: "text-foreground",
    userPreviewSecondaryIdentifier: "text-muted-foreground",
  },
};
