import FreelancerEditClient from "./FreelancerEditClient";

export default async function EditFreelancerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FreelancerEditClient id={id} />;
}
