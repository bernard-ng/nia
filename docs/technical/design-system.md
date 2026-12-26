# Design system

`src/core/ui` is a copy of the design system of Basango (`packages/ui`) and of the LegalterLaw platform
(`web/packages/ui`). Make a visual change there first, then bring it here, so that the three stay the same.

## Rules

- The window is gray. The page is one rounded panel beside the sidebar.
- Text is 13px Inter. Use the `type-*` classes of `styles/globals.css` instead of a size and a weight.
- Colors come from tokens, in light and in dark. A test refuses Tailwind palette colors in `src/features` and `src/app`.
- Color means state. Show a state with `StatusDot`; keep blue for the main action and the focus.
- Buttons are pills. An action that has only an icon is a `ToolbarIconButton`, which needs a label.

## Pages

| Page | Components |
| --- | --- |
| Table of records | `TablePage` with `ClientDataTable` and `TableToolbar` |
| Page of sections | `ListPage` with `PageToolbar` and `PageHeader` |
| One record | `PanelPage` with `PanelPageContent` and `PanelPageAside`, which holds a `PropertyPanel` |
| Settings | `SettingsDocument` with `SettingsSection`, `SettingsCard` and `SettingsRow` |
| Outside the frame | `AuthLayout` or `OnboardingLayout` |

A route names its breadcrumb in `staticData.breadcrumb`. A detail page replaces the last label with `usePageLabel`.

## Forms

- Use `useForm` with the Zod contract in `validators.onSubmit`, and the fields of `components/form-fields.tsx`.
- A form that saves shows its error next to its button. `SubmitButton` shows that it is working.
- `ConfirmDialog` asks before a deletion and says what else changes.
- Text in English and in French goes in `LocaleTabs`.
