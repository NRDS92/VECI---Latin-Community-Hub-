import { Link } from "@/i18n/navigation";
import type { PublicFreelancer } from "@ndrs92/contracts";

export default function FreelancerCard({ freelancer }: { freelancer: PublicFreelancer }) {
  return (
    <Link href={`/freelancers/${freelancer.slug}`} className="group overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <img src={freelancer.images.profile} alt="" className="h-48 w-full object-cover" />
      <div className="space-y-2 p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-orange-700">{freelancer.category.replaceAll("_", " ")}</p>
        <h3 className="text-lg font-semibold text-gray-900 group-hover:text-orange-700">{freelancer.displayName}</h3>
        <p className="text-sm font-medium text-gray-700">{freelancer.headline}</p>
        <p className="line-clamp-2 text-sm text-gray-600">{freelancer.description}</p>
        <p className="text-sm text-gray-500">{freelancer.cityId}, {freelancer.country}</p>
      </div>
    </Link>
  );
}
