import type { ClientSession } from "mongoose";
import { Publication } from "./publication.model";
import type {
    PublicationDocument,
} from "./publication.model";

import {
    PublicContentType,
} from "../constants/public-content.types";

import {
    PUBLICATION_STATUS,
    PublicationStatus,
} from "./publication-status";

export interface CreatePublicationRepositoryInput {

    entityType: PublicContentType;

    entityId: string;

    status: PublicationStatus;

    slug: string;

    seoTitle?: string;

    seoDescription?: string;

    canonicalUrl?: string;
}


/**
 * Find a publication by its domain entity.
 */
export const findByEntity = async (
    entityType: PublicContentType,
    entityId: string,
    session?: ClientSession
): Promise<PublicationDocument | null> => {

    return Publication.findOne({
        entityType,
        entityId,
    }).session(session ?? null);
};


/**
 * Create a publication.
 *
 * MongoDB unique indexes remain the final
 * authority for entity and slug uniqueness.
 */
export const create = async (
    data: CreatePublicationRepositoryInput,
    session?: ClientSession
): Promise<PublicationDocument> => {

    return session ? new Publication(data).save({ session }) : Publication.create(data);
};


/**
 * Find a publication by its ID.
 */
export const findById = async (
    publicationId: string,
    session?: ClientSession
): Promise<PublicationDocument | null> => {

    return Publication.findById(
        publicationId
    ).session(session ?? null);
};

/**
 * Find a publication by its public slug.
 *
 * Only published publications are returned because
 * this method is intended for public content resolution.
 */
export const findPublishedBySlug = async (
    slug: string
): Promise<PublicationDocument | null> => {

    return Publication.findOne({

        slug,

        status:
            PUBLICATION_STATUS.PUBLISHED,

    });

};


/**
 * Save an existing publication.
 */
export const save = async (
    publication: PublicationDocument
): Promise<PublicationDocument> => {

    return publication.save();
};

/**
 * Find published publications.
 *
 * Results are paginated to avoid loading
 * the entire publication collection into memory.
 */
export const findPublished = async (
    options?: {
        entityType?: PublicContentType;
        page?: number;
        limit?: number;
    }
): Promise<PublicationDocument[]> => {

    const {
        entityType,
        page = 1,
        limit = 1000,
    } = options || {};


    const filters: Record<
        string,
        unknown
    > = {

        status:
            PUBLICATION_STATUS.PUBLISHED,

    };


    if (entityType) {

        filters.entityType =
            entityType;

    }


    const safePage =
        Math.max(page, 1);

    const safeLimit =
        Math.min(
            Math.max(limit, 1),
            1000
        );


    const skip =
        (safePage - 1) *
        safeLimit;


    console.log(
        "🔎 Sitemap query:",
        filters
    );


    const publications =
        await Publication
            .find(filters)
            .sort({
                updatedAt: -1,
            })
            .skip(skip)
            .limit(safeLimit);


    console.log(
        "🗺️ Published publications found:",
        publications.length
    );


    if (publications.length > 0) {

        console.log(
            "📄 Publications:",
            publications.map(
                (publication) => ({
                    id:
                        publication._id.toString(),

                    entityType:
                        publication.entityType,

                    entityId:
                        publication.entityId,

                    slug:
                        publication.slug,

                    status:
                        publication.status,
                })
            )
        );

    }


    return publications;
};