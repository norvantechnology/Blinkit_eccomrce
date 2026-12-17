import { redirect } from 'next/navigation';

export default function GiftCardsRedirectPage() {
  redirect('/account/gifts');
}
