import { useEffect, useState } from 'react';
import './App.css';
import idl from './idl.json';
import { Connection, PublicKey, clusterApiUrl } from '@solana/web3.js';
import { Program, AnchorProvider, web3, utils } from '@project-serum/anchor';
import { Buffer } from 'buffer';

window.Buffer = Buffer;

const programID = new PublicKey(idl.address);
const network = clusterApiUrl('devnet');
const opts = {
  preflightCommitment: 'processed'
};
const { SystemProgram } = web3;

const App = () => {
  const [walletAddress, setWalletAddress] = useState(null);
  const [campaigns, setCampaigns] = useState([]);

  const getProvider = () => {
    const connection = new Connection(network, opts.preflightCommitment);
    const provider = new AnchorProvider(
      connection, window.solana, opts.preflightCommitment,
    );
    return provider;
  }

  const checkIfWalletIsConnected = async () => {
    try {
      const { solana } = window;
      if (solana && solana.isPhantom) {
        console.log('Phantom wallet found!');
        const response = await solana.connect({ onlyIfTrusted: true });
        console.log(
          'Connected with Public Key:',
          response.publicKey.toString()
        );
        setWalletAddress(response.publicKey.toString());
      }
      else {
        console.log('Not found');
      }
    } catch (error) {
      console.log(error);
    }
  }

  const connectWallet = async () => {
    const { solana } = window;
    if (solana) {
      const response = await solana.connect();
      console.log(
        'Connected with Public Key:',
        response.publicKey.toString()
      );
      setWalletAddress(response.publicKey.toString());
    }
  }

  const createCampaign = async () => {
    try {
      const provider = getProvider();
      const program = new Program(idl, programID, provider);
      const [campaign] = await PublicKey.findProgramAddress(
        [utils.bytes.utf8.encode('CAMPAIGN_DEMO'), provider.wallet.publicKey.toBuffer()],
        program.programId
      );
      await program.rpc.create('campaign name', 'campaign description', 
      {
        accounts: {
          campaign,
          user: provider.wallet.publicKey,
          system_program: SystemProgram.programId,
        }
      });

      console.log('Campaign created with address:', campaign.toString());
    }
    catch (error) {
      console.log('Error creating campaign:', error);
    }
  }

  const getCampaigns = async () => {
    try {
      const provider = getProvider();
      const program = new Program(idl, programID, provider);
      Promise.all(
        (await provider.connection.getProgramAccounts(program.programId)).map(
          async (campaign) => ({
            ...(await program.account.campaign.fetch(campaign.pubkey)),
            pubkey: campaign.pubkey.toString(),
          })
        )
      ).then((campaigns) => setCampaigns(campaigns));
    }
    catch (error) {
      console.log('Error fetching campaigns:', error);
    }
  }

  const renderNotConnectedContainer = () => (
    <button className="cta-button connect-wallet-button" onClick={connectWallet}>
      Connect to Wallet
    </button>
  );

  const renderConnectedContainer = () => (
    <>
      <button className="cta-button connect-wallet-button" onClick={createCampaign}>
        Create Campaign
      </button>
      <button onClick={getCampaigns}>
        Get campaigns
      </button>
      <br/>
      {
        campaigns.map(campaign => (
          <>
            <p>Campaign ID: {campaign.pubkey.toString()}</p>
            <p>Balance: {campaign.amountDonated}</p>
            <p>Name: {campaign.name}</p>
          </>
        ))
      }
    </>
  );

  useEffect(() => {
    const onLoad = async () => {
      await checkIfWalletIsConnected();
    }
    window.addEventListener('load', onLoad);
    return () => window.removeEventListener('load', onLoad);    
  }, []);


  return (
    <div className="App">
      <div className="container">
        <div className="header-container">
          <p className="header">🍀 Solana Crowdfunding 🍀</p>
          <p className="sub-text">A simple crowdfunding app built on Solana.</p>
          {!walletAddress && renderNotConnectedContainer()}
          {walletAddress && renderConnectedContainer()}
        </div>
      </div>
    </div>
  )
}

export default App;
