## Authentication [DEPCRECATED , SUPABASE]

I used react-hook-form library for dealing with all forms / manage states for inputs

[https://react-hook-form.com/get-started]
[https://react-hook-form.com/docs/useform]

Even though react-hook-form library has ways of implementing validations, I always preferred using an external library, and using it's schemas in react-hook-form

[https://www.npmjs.com/package/yup]

As for Supabase Auth implementation, I implemented it in many projects before, I simply just copied old code + refactored it for our current scope

[https://supabase.com/docs/guides/auth]
[https://supabase.com/docs/guides/getting-started/tutorials/with-nextjs]

---

## ROUTES HANDLERS & SUPABASE RPC

for nextjs api routes:
[https://nextjs.org/docs/app/api-reference/file-conventions/route]
[https://nextjs.org/docs/app/getting-started/route-handlers]
[https://nextjs.org/docs/app/api-reference/file-conventions/route#url-query-parameters]

---

for supabase RPC functions call (creating them is via basic psql, but calling them from js is via rpc method):
[https://supabase.com/docs/reference/javascript/rpc]

needed to know how upsert works in supa
[https://supabase.com/docs/reference/javascript/upsert]

---

## AUTHENTICATION [JWT]

[https://nextjs.org/docs/app/guides/authentication]
[https://www.npmjs.com/package/bcryptjs]
[https://nextjs.org/docs/app/api-reference/functions/cookies]

creating the auth context (already done it in previous apps thro a youtube tutorial, and always has been my favorite way for auth persistence, still did need a refresher on how to do it, so read some docs again & rewatch the tutorial):
[https://stackoverflow.com/questions/62366578/how-to-use-context-with-hooks-for-authentication]
[https://react.dev/reference/react/createContext]
[https://react.dev/reference/react/useContext]
[https://www.youtube.com/watch?v=2-6K-TMA-nw]

[https://nextjs.org/docs/13/app/building-your-application/routing/middleware]
[https://medium.com/@turingvang/nextjs-middleware-auth-56a2da4ea341]

As for email sending (for password reset + email confirmation):
[https://resend.com/docs/send-with-nextjs] (Using this service in work, it's awesome)
[https://blog.logrocket.com/implementing-secure-password-reset-node-js/] (for password reset, honestly just used their diagram)

As for google, I wanted a way to resolve google tokens (oauth) to Jose verifiable tokens

During my research, I was basically thinking (how do I resolve the token to _any_ third party provider)
I found this article by oauth
[https://open.spotify.com/track/4lakkLbCQEspx5Po9JWBkw?si=90078451e535412d]
Which gave me the answer: JWKS

Then looked through Jose docs
and I found this [https://github.com/panva/jose/blob/main/docs/jwks/remote/functions/createRemoteJWKSet.md]

Rest was basically looking through old stack-overflow examples

As for displaying the sign-in provider pop-up
[https://developers.google.com/identity/gsi/web/guides/display-button]

Honestly was my first time adding a script in nextjs [God bless supabase auth]. so I had to search and found this component:
[https://nextjs.org/docs/app/api-reference/components/script]

I had a types issue, where TS was yelling, and I found this to help [with a little AI help too --]
[https://stackoverflow.com/questions/47130406/extending-global-types-e-g-window-inside-a-typescript-module]

---

## SUPABASE BUCKET

Goal: Store PDF / docs, store images mainly. will not be used for videos. will be using Google Drive API for that.
Note: will be creating the buckets themselves via Supabase dashboard, even though it can be done with code [https://supabase.com/docs/guides/storage/buckets/creating-buckets], you can see the dashboard guide, in the same link above, it's super simple.

[https://supabase.com/docs/guides/storage/uploads/standard-uploads]
[https://supabase.com/docs/guides/storage/serving/downloads]
[https://supabase.com/docs/guides/storage/management/delete-objects]
[https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/MIME_types/Common_types]

## Export Data from SQL to different formats

[https://stackoverflow.com/questions/70871254/how-can-i-export-a-json-object-to-excel-using-nextjs-react]

---

## Google Drive Upload

[https://www.youtube.com/watch?v=1y0-IfRW114]
[https://developers.google.com/oauthplayground/]

---

## SIMULATOR

### FABRIC JS

[https://www.youtube.com/watch?v=eSiEBH7D1mM] (honestly, this entire youtube series was used to learn fabricjs basics)
[https://fabricjs.com/docs/] (the docs were also used)
[https://stackoverflow.com/questions/56565640/updated-version-of-delete-button-as-control-replacement-for-object-in-fabricjs]
[https://stackoverflow.com/questions/14971363/how-can-i-disable-scaling-points-of-canvas-elements-using-fabric-js]
[https://fabricjs.com/docs/using-custom-properties/]

These two helped me draw lines between inputs / input | output
[https://stackoverflow.com/questions/60753858/fabric-js-line-from-point-to-point]
[https://jsfiddle.net/77vg88mc/34/]

[https://stackoverflow.com/questions/34047094/fabricjs-catch-click-on-object-inside-group]

Loading SVG (Most examples were about V3 OR V4, was a bit challenging tbh)
[https://medium.com/@aditi.6ti/de-serialize-a-string-representing-svg-document-to-canvas-using-fabricjs-9ccac869bab6]
[https://deepwiki.com/fabricjs/fabric.js/8.2-svg-parsing-and-export]
[https://fabricjs.com/api/functions/parsesvgdocument]
[https://fabricjs.com/api/functions/loadsvgfromurl]

After using Polyline for wires, I switched to using simple Lines, found this helpful:
[https://stackoverflow.com/questions/23459254/fabric-js-find-the-center-of-an-object-rect-in-a-group]
[https://stackoverflow.com/questions/38999034/how-does-transforming-points-with-a-transformmatrix-work-in-fabricjs]

## RANDOMS

Turns out, firefox does not support datetime-local component, so I'm using a light weight library:
[https://reactdatepicker.com/#example-locale-with-time]

I first implemented the component directly, BUT was looking through the react-hook-form docs to see how to implement date input properly and found a dedicated component for dealing with external components!
[https://react-hook-form.com/docs/usecontroller/controller]

Get the MIME type of a file, for conditional uploading for bucket / drive
[https://www.geeksforgeeks.org/javascript/javascript-webapi-file-file-type-property/]

For the simulautor page, I used ResizeObserver to detect canvas container size changes, for the sidebar open and close
[https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver]
