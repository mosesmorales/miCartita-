// Generated from contracts/ by scripts/sync-contracts.sh. Do not edit it by hand.

export interface paths {
    "/api/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Health
         * @description Answers without a database. The theme count shows that the shared files were deployed.
         */
        get: operations["getHealth"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/letters": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Letters
         * @description My letters, the last one edited first.
         */
        get: operations["listLetters"];
        put?: never;
        /**
         * Create Letter
         * @description Creates a draft. Its photos are uploaded afterwards, because they need its id.
         */
        post: operations["createLetter"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/letters/{letter_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get Letter */
        get: operations["getLetter"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Save Letter
         * @description Replaces the content of a draft. Repeating the same request is safe.
         */
        patch: operations["saveLetter"];
        trace?: never;
    };
    "/api/letters/{letter_id}/publish": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Publish Letter
         * @description Freezes the letter and opens its link. To change it afterwards there is reopenLetter. A 409
         *     means that it was already published: getLetter has the slug.
         */
        post: operations["publishLetter"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/letters/{letter_id}/reopen": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Reopen Letter
         * @description Turns a published letter back into a draft. Its link answers 404 until it is published
         *     again, and then it is the same one. Repeating the same request is safe.
         */
        post: operations["reopenLetter"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/photos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Upload Photo
         * @description Uploads a WebP, JPEG or PNG for a draft, of up to 1.5 MB, or 4 MB for the
         *     administrator. The id is the photoId to use in it.
         */
        post: operations["uploadPhoto"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/photos/{photo_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Photo
         * @description One of my photos, also while its letter is a draft.
         */
        get: operations["getPhoto"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Session
         * @description Who has signed in, or null. It also leaves the CSRF cookie that every write needs.
         */
        get: operations["getSession"];
        put?: never;
        /**
         * Sign In
         * @description With a 429, the Retry-After header says how many seconds to wait.
         */
        post: operations["signIn"];
        /** Sign Out */
        delete: operations["signOut"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/accounts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Sign Up
         * @description Creates an account and leaves it signed in. In a 422, `problems` names each field.
         */
        post: operations["signUp"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/public/letters/{slug}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Public Letter
         * @description The letter, or what is needed to ask for its password. A draft answers 404.
         */
        get: operations["getPublicLetter"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/public/letters/{slug}/unlock": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Unlock Public Letter
         * @description Answers the letter and leaves a cookie that opens it, with its photos, for 30 minutes.
         *     With a 429, the Retry-After header says how many seconds to wait.
         */
        post: operations["unlockPublicLetter"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/public/letters/{slug}/photos/{photo_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Public Photo
         * @description A photo of a published letter. With a password, it also needs the cookie of unlock.
         */
        get: operations["getPublicPhoto"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        /** Health */
        Health: {
            /**
             * Status
             * @constant
             */
            status: "ok";
            /** Themes */
            themes: number;
        };
        /** LetterSummary */
        LetterSummary: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Status
             * @enum {string}
             */
            status: "draft" | "published";
            /**
             * Slug
             * @description Its address is /c/{slug}. A draft has one if it was published before, and it opens nothing until it is published again.
             */
            slug: string | null;
            theme: components["schemas"]["ThemeRef"];
            /**
             * Excerpt
             * @description How the letter begins, to recognize it in a list.
             */
            excerpt: string;
            /** Haspassword */
            hasPassword: boolean;
            /**
             * Createdat
             * Format: date-time
             */
            createdAt: string;
            /**
             * Updatedat
             * Format: date-time
             */
            updatedAt: string;
            /** Publishedat */
            publishedAt: string | null;
        };
        /** ThemeRef */
        ThemeRef: {
            /** Id */
            id: string;
            /** Version */
            version: number;
        };
        /**
         * ApiError
         * @description `detail` is ready to show, in Spanish. `problems` says where, when there is more than one.
         */
        ApiError: {
            /**
             * Code
             * @enum {string}
             */
            code: "already_published" | "csrf_failed" | "email_taken" | "invalid_account" | "invalid_letter" | "invalid_password" | "invalid_request" | "letter_locked" | "limit_reached" | "not_found" | "not_signed_in" | "photo_too_large" | "photo_type_not_allowed" | "photos_unavailable" | "too_many_attempts" | "wrong_credentials" | "wrong_password";
            /** Detail */
            detail: string;
            /** Problems */
            problems: components["schemas"]["ProblemOut"][];
        };
        /** ProblemOut */
        ProblemOut: {
            /** Path */
            path: string;
            /** Message */
            message: string;
        };
        /** DraftIn */
        DraftIn: {
            content: components["schemas"]["Letter"];
        };
        /**
         * Letter
         * @description What a letter says and how it is arranged. Positions and sizes are fractions of the sheet, so it looks the same on a phone and on a laptop.
         */
        Letter: {
            /**
             * @description Version of this format. A published letter never changes, so a future format has to tell them apart.
             * @constant
             */
            schemaVersion: 1;
            theme: {
                id: components["schemas"]["LetterSlug"];
                version: number;
            };
            /** @description Height of the sheet divided by its width. A long letter is a taller sheet. */
            sheetRatio: number;
            /** @description Painted in this order, so the last one is on top. Screen readers follow it too, so the texts go in reading order. */
            elements: components["schemas"]["LetterElement"][];
        };
        /** SavedLetter */
        SavedLetter: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Status
             * @enum {string}
             */
            status: "draft" | "published";
            /**
             * Slug
             * @description Its address is /c/{slug}. A draft has one if it was published before, and it opens nothing until it is published again.
             */
            slug: string | null;
            theme: components["schemas"]["ThemeRef"];
            /**
             * Excerpt
             * @description How the letter begins, to recognize it in a list.
             */
            excerpt: string;
            /** Haspassword */
            hasPassword: boolean;
            /**
             * Createdat
             * Format: date-time
             */
            createdAt: string;
            /**
             * Updatedat
             * Format: date-time
             */
            updatedAt: string;
            /** Publishedat */
            publishedAt: string | null;
            content: components["schemas"]["Letter"];
            /** Passwordhint */
            passwordHint: string;
        };
        /** PublishIn */
        PublishIn: {
            /** Password */
            password?: string | null;
            /** Passwordhint */
            passwordHint?: string | null;
            /**
             * Removepassword
             * @description Only matters in a letter that had a password. Without a new one and without this, it keeps the one it had.
             * @default false
             */
            removePassword: boolean;
        };
        /** PhotoOut */
        PhotoOut: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Letterid
             * Format: uuid
             */
            letterId: string;
        };
        /** Account */
        Account: {
            /**
             * Name
             * @description How the person signs. Empty for users made in the admin.
             */
            name: string;
            /** Email */
            email: string;
        };
        /** Session */
        Session: {
            /** @description Null while nobody has signed in. */
            account: components["schemas"]["Account"] | null;
        };
        /** SignInIn */
        SignInIn: {
            /** Email */
            email: string;
            /**
             * Password
             * Format: password
             */
            password: string;
        };
        /** SignUpIn */
        SignUpIn: {
            /** Email */
            email: string;
            /**
             * Password
             * Format: password
             */
            password: string;
            /** Name */
            name: string;
        };
        /**
         * LockedLetter
         * @description Enough to draw the envelope and to ask for the password.
         */
        LockedLetter: {
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            access: "locked";
            theme: components["schemas"]["ThemeRef"];
            /**
             * Passwordhint
             * @description Empty when there is no hint.
             */
            passwordHint: string;
        };
        /** OpenLetter */
        OpenLetter: {
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            access: "open";
            content: components["schemas"]["Letter"];
        };
        /** UnlockIn */
        UnlockIn: {
            /**
             * Password
             * Format: password
             */
            password: string;
        };
        /** LetterElement */
        LetterElement: components["schemas"]["TextElement"] | components["schemas"]["StickerElement"] | components["schemas"]["TapeElement"] | components["schemas"]["PhotoElement"];
        LetterSlug: string;
        /** @description Center of the element. 0 is the left or top edge of the sheet and 1 the right or bottom edge. */
        LetterPosition: number;
        /** @description Width as a fraction of the width of the sheet, or height as a fraction of its height, before turning. */
        LetterSize: number;
        /** @description Clockwise degrees around the center of the element. */
        LetterRotation: number;
        /** @description True while the automatic decoration owns the element, so that trying again never touches what was placed by hand. */
        LetterAuto: boolean;
        /** TextElement */
        TextElement: {
            /** @constant */
            type: "text";
            x: components["schemas"]["LetterPosition"];
            y: components["schemas"]["LetterPosition"];
            width: components["schemas"]["LetterSize"];
            height: components["schemas"]["LetterSize"];
            rotation: components["schemas"]["LetterRotation"];
            /** @description Plain text with line breaks. It is never read as HTML. */
            text: string;
            /** @description Fraction of the width of the sheet. The minimum gives 16 px once the sheet is 356 px wide, which is what a 390 px phone leaves with a small margin. */
            fontSize: number;
            /**
             * @description Left when missing.
             * @enum {unknown}
             */
            align?: "left" | "center" | "right";
        };
        /** StickerElement */
        StickerElement: {
            /** @constant */
            type: "sticker";
            x: components["schemas"]["LetterPosition"];
            y: components["schemas"]["LetterPosition"];
            width: components["schemas"]["LetterSize"];
            height: components["schemas"]["LetterSize"];
            rotation: components["schemas"]["LetterRotation"];
            /** @description One of the stickers of the theme. */
            sticker: components["schemas"]["LetterSlug"];
            auto?: components["schemas"]["LetterAuto"];
        };
        /**
         * TapeElement
         * @description A strip of the tape of the theme. The width is its length.
         */
        TapeElement: {
            /** @constant */
            type: "tape";
            x: components["schemas"]["LetterPosition"];
            y: components["schemas"]["LetterPosition"];
            width: components["schemas"]["LetterSize"];
            height: components["schemas"]["LetterSize"];
            rotation: components["schemas"]["LetterRotation"];
            auto?: components["schemas"]["LetterAuto"];
        };
        /**
         * PhotoElement
         * @description An instant photo. The size includes its white frame, and the picture is cropped to fill it.
         */
        PhotoElement: {
            /** @constant */
            type: "photo";
            x: components["schemas"]["LetterPosition"];
            y: components["schemas"]["LetterPosition"];
            width: components["schemas"]["LetterSize"];
            height: components["schemas"]["LetterSize"];
            rotation: components["schemas"]["LetterRotation"];
            /** @description Id that the API gave to the photo, a UUID. */
            photoId: string;
            /** @description Handwritten line on the white frame. */
            caption?: string;
            /** @description What the photo shows, for people who use a screen reader. */
            alt?: string;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    getHealth: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Health"];
                };
            };
        };
    };
    listLetters: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LetterSummary"][];
                };
            };
            /** @description Unauthorized */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
        };
    };
    createLetter: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DraftIn"];
            };
        };
        responses: {
            /** @description Created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LetterSummary"];
                };
            };
            /** @description Unauthorized */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Forbidden */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Unprocessable Content */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
        };
    };
    getLetter: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                letter_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SavedLetter"];
                };
            };
            /** @description Unauthorized */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Not Found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Unprocessable Content */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
        };
    };
    saveLetter: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                letter_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DraftIn"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LetterSummary"];
                };
            };
            /** @description Unauthorized */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Forbidden */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Not Found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Conflict */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Unprocessable Content */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
        };
    };
    publishLetter: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                letter_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PublishIn"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LetterSummary"];
                };
            };
            /** @description Unauthorized */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Forbidden */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Not Found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Conflict */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Unprocessable Content */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
        };
    };
    reopenLetter: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                letter_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LetterSummary"];
                };
            };
            /** @description Unauthorized */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Forbidden */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Not Found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Unprocessable Content */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
        };
    };
    uploadPhoto: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": {
                    /**
                     * Letterid
                     * Format: uuid
                     */
                    letterId: string;
                    /**
                     * File
                     * Format: binary
                     */
                    file: string;
                };
            };
        };
        responses: {
            /** @description Created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PhotoOut"];
                };
            };
            /** @description Unauthorized */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Forbidden */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Not Found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Conflict */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Content Too Large */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Unsupported Media Type */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Unprocessable Content */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Service Unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
        };
    };
    getPhoto: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                photo_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/*": string;
                };
            };
            /** @description Unauthorized */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Not Found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Unprocessable Content */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Service Unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
        };
    };
    getSession: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Session"];
                };
            };
        };
    };
    signIn: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SignInIn"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Session"];
                };
            };
            /** @description Forbidden */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Unprocessable Content */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Too Many Requests */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
        };
    };
    signOut: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Session"];
                };
            };
            /** @description Forbidden */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
        };
    };
    signUp: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SignUpIn"];
            };
        };
        responses: {
            /** @description Created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Session"];
                };
            };
            /** @description Forbidden */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Conflict */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Unprocessable Content */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Too Many Requests */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
        };
    };
    getPublicLetter: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OpenLetter"] | components["schemas"]["LockedLetter"];
                };
            };
            /** @description Not Found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
        };
    };
    unlockPublicLetter: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                slug: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UnlockIn"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OpenLetter"];
                };
            };
            /** @description Forbidden */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Not Found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Unprocessable Content */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Too Many Requests */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
        };
    };
    getPublicPhoto: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                slug: string;
                photo_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/*": string;
                };
            };
            /** @description Forbidden */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Not Found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Unprocessable Content */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
            /** @description Service Unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiError"];
                };
            };
        };
    };
}
