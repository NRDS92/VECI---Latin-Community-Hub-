import {
    Request,
    Response,
} from "express";

import {
    catchAsync,
} from "../../../utils/catchAsync";

import {
    resolveBySlug,
} from "./public-content.resolver";
import { PUBLIC_CONTENT_TYPES } from "../constants/public-content.types";
import { AppError } from "../../errors/AppError";


export const getPublicContentBySlug =
    catchAsync(
        async (
            req: Request,
            res: Response
        ) => {

            const slugParam =
                req.params.slug;


            if (
                typeof slugParam !== "string"
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid slug.",

                    code:
                        "INVALID_PUBLIC_CONTENT_SLUG",

                });

            }


            let result: Awaited<ReturnType<typeof resolveBySlug>>;
            try {
                result = await resolveBySlug(slugParam);
            } catch (error) {
                if (error instanceof AppError && error.statusCode === 404) {
                    res.setHeader("Cache-Control", "no-store");
                }
                throw error;
            }

            if (result.publication.entityType === PUBLIC_CONTENT_TYPES.FREELANCER) {
                res.setHeader("Cache-Control", "no-store");
            }


            res.json({

                success: true,

                data: result,

            });

        }
    );
