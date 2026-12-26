The User said where the spec is: `specPlace`, a path (relative to the folder `repo` unless
absolute), a URL, or an issue (fetched by the workflow `trackerDoc` describes). Read those variables,
then read the spec at that place. Change nothing there, and look nowhere else: when the place cannot
be read, the User is asked again.

Return the variables:

- `event`: `specFound`, or `specUnreadable` when nothing could be read at the place.
- `spec`: for a file, its absolute path; for a URL or an issue, its fetched contents; `""` when it
  could not be read.
