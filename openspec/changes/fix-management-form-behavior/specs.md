# Specifications

## Form lifecycle

- Create always starts from empty defaults.
- Edit always starts from the selected record.
- Closing or cancelling clears stale state.

## Employee code

- Employee code is normalized and accepted only during creation.
- Update requests cannot change it and the API rejects attempts to do so.

## Department combobox

- Search matches department code or name through the existing organization-scoped API.
- Only active departments may be newly assigned.
- Existing inactive assignments remain visible while editing.
