import DetalheLivro from '@/components/DetalheLivro';

export const metadata = {
  title: 'Detalhes do livro',
};

export default function LivroPage({ params }) {
  return <DetalheLivro id={params.id} />;
}
