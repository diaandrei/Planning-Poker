import type { NextPage } from 'next';
import Head from 'next/head';
import PlanningPokerApp from '../components/PlanningPokerApp';

const Home: NextPage = () => {
  return (
    <>
      <Head>
        <title>Planning Poker App</title>
        <meta name="description" content="Agile estimation tool for development teams" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main>
        <PlanningPokerApp />
      </main>
    </>
  );
};

export default Home;