# Gate G3 — cohort selection dossier (Day-1)

Generated: 2026-12-05T03:09:01.032Z

Candidates enumerated: 1912 (asset types: stock, commodity, etf) · shortlisted: 240 · **eligible: 157** · pass criterion ≥ 3: PASS

Upstream calls: 258 (list 3, detail 0, markets batches 15, tickers 240) at ≥ 3.1s spacing.

Projected budget: ≤ 25 calls per member per evaluation → 8400 over 14 days per member (12600 with 50% contingency); full K = 3 watchlist 75/cycle → 25200 (37800 with contingency), under the 60,000 gate G8 ceiling.

## Ranked eligible shortlist

Eligible first, then aggregate qualified 24 h USD volume descending, ties by rwaId ascending.

| Rank | RWA | Symbol | Issuers | Solana issuers | Qualified 24h volume (USD) | Target issuer | Target solana address |
|---|---|---|---|---|---|---|---|
| 1 | gold | xau | 15 | 5 | 652371500.00 | paxos-ecosystem | 5GgRAEmv8ZxF2PR5hY72Qs5x1bnQ6UK2RbTPoqJ3wSwW |
| 2 | nvidia | nvda | 13 | 4 | 220894247.95 | xstocks-ecosystem | Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh |
| 3 | direxion-daily-semi-bull-3x-etf | soxl | 7 | 3 | 116672655.00 | ondo-tokenized-assets | isRSJECP9yFPv9YejzGUdjzAGHbF2x5DpVeDqAiondo |
| 4 | anthropic | ant | 8 | 2 | 104979218.00 | xstocks-ecosystem | XsYzw7XHj8K2WHeoeNQVyevMmzjzXfcJ8tQ4FmdN1DL |
| 5 | spacex | spcx | 13 | 4 | 83149859.51 | backpack-securities-ecosystem | SPCXxcqXj6e5dJDVNovHN8744zkbhM2bYudU45BimGb |
| 6 | direxion-daily-semi-bear-3x-etf | soxs | 6 | 3 | 60487487.00 | ondo-tokenized-assets | ivnSAcjCqEtWYTKFbqYe8YoqRZqCBfT4BGP5G1nondo |
| 7 | microstrategy | mstr | 11 | 3 | 59608178.19 | xstocks-ecosystem | XsP7xzNPvEHS1m6qfanPUGjNmdnmsLKEoNAnHjdxxyZ |
| 8 | sandisk | sndk | 9 | 3 | 59391115.59 | backpack-securities-ecosystem | SNDKbwMUQvZhnLnxLduradgLHG5KrPuKwpnrkkGRhfH |
| 9 | alphabet-class-a | googl | 12 | 4 | 50604669.99 | ondo-tokenized-assets | bbahNA5vT9WJeYft8tALrH1LXWffjwqVoUbqYa1ondo |
| 10 | micron-technology | mu | 10 | 2 | 49936109.41 | backpack-securities-ecosystem | MUxEsUKSMACyw5fZf68wxf5FLnZVhtU9CwH8uNNGay1 |
| 11 | circle-internet-group | crcl | 11 | 4 | 43838740.70 | xstocks-ecosystem | XsueG8BtpquVJX9LVLLEGuViXUungE6WmK5YZ3p3bd1 |
| 12 | invesco-qqq-etf | qqq | 9 | 2 | 42769937.00 | ondo-tokenized-assets | HrYNm6jTQ71LoFphjVKBTdAE4uja7WsmLG8VxB8ondo |
| 13 | spdr-s-p-500-etf-trust | spy | 9 | 3 | 40384849.38 | xstocks-ecosystem | XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W |
| 14 | tesla | tsla | 12 | 4 | 34705817.19 | xstocks-ecosystem | XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB |
| 15 | coinbase | coin | 10 | 3 | 25115637.85 | xstocks-ecosystem | Xs7ZdzSHLU9ftNJsii5fCeJhoRWSC32SQGzGQtePxNu |
| 16 | meta-platforms | meta | 12 | 4 | 24033940.08 | xstocks-ecosystem | Xsa62P5mvPszXL1krVUnU5ar38bBSVcWAB6fmPCo5Zu |
| 17 | sk-hynix | skhy | 9 | 2 | 23352816.28 | backpack-securities-ecosystem | SKHYhSjuRWHgikq8eRKbtBbpABgJSkd7ytQV14i9EQ3 |
| 18 | amazon | amzn | 12 | 4 | 21975121.00 | xstocks-ecosystem | Xs3eBt7uRfJX8QUs4suhyU8p2M6DoUDrJyWBa8LLZsg |
| 19 | proshares-ultrapro-qqq | tqqq | 6 | 2 | 19625405.00 | ondo-tokenized-assets | 14W1itEkV7k1W819mLSknFTaMmkCtPokbF2tRkPUondo |
| 20 | apple | aapl | 12 | 4 | 18447429.76 | xstocks-ecosystem | XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp |
| 21 | robinhood-markets | hood | 9 | 3 | 15524525.23 | xstocks-ecosystem | XsvNBAYkrDRNhA7wPHQfX3ZUXZyZLdnCQDfHZ56bzpg |
| 22 | intel | intc | 10 | 3 | 14386772.62 | ondo-tokenized-assets | cJpUMp5R7rZ6fGeLHbHhrRuJzK9mkyKDjZqNpT3ondo |
| 23 | nebius-group | nbis | 7 | 3 | 13971824.00 | ondo-tokenized-assets | DiRshqNDE68bWbGdLHm1GwQ76MvWQG3af6w1NdQondo |
| 24 | amd | amd | 10 | 3 | 11190412.38 | ondo-tokenized-assets | 14diAn5z8kjrKwSC8WLqvBqqe5YmihJhjxRxd8Z6ondo |
| 25 | microsoft | msft | 11 | 3 | 8906997.98 | ondo-tokenized-assets | FRmH6iRkMr33DLG6zVLR7EM4LojBFAuq6NtFzG6ondo |
| 26 | bitmine-immersion-technologies | bmnr | 7 | 1 | 6916095.33 | ondo-tokenized-assets | MYXqkDYbzr7vjXAz2BapR4AiYRXzoikGirrLoRzondo |
| 27 | oracle | orcl | 8 | 2 | 6812808.77 | ondo-tokenized-assets | GmDADFpfwjfzZq9MfCafMDTS69MgVjtzD7Fd9a4ondo |
| 28 | ishares-msci-south-korea-etf | ewy | 6 | 2 | 6614575.00 | ondo-tokenized-assets | C8pSaSgjkiTWixS3GM6Hxd6HKnKrgAbY9WDgfVeondo |
| 29 | roundhill-memory-etf | dram | 7 | 3 | 6525281.67 | ondo-tokenized-assets | oXeD5ZesXfJQ3mxtuZdMaccUsWrE8r1SnpYRP2Bondo |
| 30 | spdr-gold-shares | gld | 6 | 2 | 6414730.00 | xstocks-ecosystem | Xsv9hRk1z5ystj9MhnA7Lq4vjSsLwzL2nxrwmwtD3re |
| 31 | take-two-interactive-software | ttwo | 7 | 3 | 5546057.71 | backpack-securities-ecosystem | TTWofwAge91oFhZs7kpQdyrVRkmevgM88xijGvQFbKo |
| 32 | moderna | mrna | 9 | 3 | 5244019.33 | ondo-tokenized-assets | 14VP7DvCAdBCc5XGNZkPt6zhtPzJrWWS64Koxtxyondo |
| 33 | palantir-technologies | pltr | 11 | 4 | 5035650.57 | ondo-tokenized-assets | HfsnTS5qtdStwec9DfBrunRqnAMYMMz1kjv9Hu9ondo |
| 34 | broadcom | avgo | 10 | 3 | 4938007.00 | ondo-tokenized-assets | 1FWZtdWN7y38BSXGzbs8D6Shk88oL9atDNgbVz9ondo |
| 35 | axt | axti | 6 | 2 | 3987613.00 | ondo-tokenized-assets | Z1K14ngynqmrmfRSC2dRZGs1ghmnDKiiahjaM2condo |
| 36 | netflix | nflx | 8 | 3 | 3562771.00 | ondo-tokenized-assets | g4KnPrxPLeeKkwvDmZFMtYQPM64eHeShbD55vK6ondo |
| 37 | alibaba | baba | 7 | 2 | 3344625.67 | ondo-tokenized-assets | 1zvb9ELBFShBCWKEk5jRTJAaPAwtVt7quEXx1X4ondo |
| 38 | lumentum | lite | 7 | 2 | 3155195.00 | ondo-tokenized-assets | YrquZHx3f6sXsnZZAQiVsyQfvHwLmn2XTkDiZ1uondo |
| 39 | hims-hers-health | hims | 9 | 3 | 3037126.04 | ondo-tokenized-assets | bdh3njeo19d2TBLAKTGvCWdSoArfVw8uZBAJHY4ondo |
| 40 | cerebras-systems | cbrs | 6 | 2 | 2993685.00 | ondo-tokenized-assets | c7KEKjzaTQYpTrHM2db8yq3bikPpcXrHgBV8Qcgondo |
| 41 | mcdonald-s | mcd | 7 | 2 | 2901685.00 | xstocks-ecosystem | XsqE9cRRpzxcGKDXj1BJ7Xmg4GRhZoyY1KpmGSxAWT2 |
| 42 | iren | iren | 6 | 2 | 2659938.00 | ondo-tokenized-assets | 13QHuepdhtJ3urNsV9i1hdL8nQoca2G7ZaLzb5FYondo |
| 43 | applied-optoelectronics | aaoi | 7 | 2 | 2546158.00 | ondo-tokenized-assets | YuFZvc8JCN3a6BUAqwnbY4AnhuVEXD4V7QnBTmwondo |
| 44 | ishares-silver-trust | slv | 6 | 2 | 2540652.70 | ondo-tokenized-assets | iy11ytbSGcUnrjE6Lfv78TFqxKyUESfku1FugS9ondo |
| 45 | marvell-technology | mrvl | 9 | 3 | 2412622.57 | ondo-tokenized-assets | FovBwhoV5KQjZCdhoM6jgXYwXLX3F8vgAfvmLH7ondo |
| 46 | taiwan-semiconductor-manufacturing | tsm | 7 | 2 | 2357114.65 | ondo-tokenized-assets | keybg184d4vyXeQdFqs4o99YsMg7xBthxTJ6Ky3ondo |
| 47 | asml-holding-nv | asml | 7 | 2 | 2161492.68 | ondo-tokenized-assets | 1eLZPRsn8bAKmoxsqDMH9Q2m2k7GMNp6RLSQGm8ondo |
| 48 | trump-media-technology-group | djt | 7 | 2 | 2116861.00 | backpack-securities-ecosystem | DJTu7vi8norVzdVAffgvb39VP7wjKeTsgaMBJrzfxvoF |
| 49 | proshares-ultrapro-short-qqq | sqqq | 5 | 1 | 1835231.00 | ondo-tokenized-assets | D1tu7Fnm3cCpKyyPXrqm5GXShPqMj7a2SEjjq9fondo |
| 50 | amc-entertainment | amc | 7 | 2 | 1762355.22 | backpack-securities-ecosystem | AMC1qwR9KhiyrQBRPrxnfo4JfMeMZqEBvt5tgTytNNoc |
| 51 | ibm | ibm | 8 | 3 | 1614385.01 | backpack-securities-ecosystem | BMKdM4yUxX12moFqVk195k7coMbaybd4RUKCUdm7D1Sk |
| 52 | united-states-oil-fund | uso | 6 | 2 | 1598847.80 | ondo-tokenized-assets | rpydAzWdCy85HEmoQkH5PVxYtDYQWjmLxgHHadxondo |
| 53 | coreweave | crwv | 7 | 2 | 1558202.00 | ondo-tokenized-assets | BfPGpgNyxe6rjAru1EJarjSBAcCABuMF5L32v7nondo |
| 54 | costco | cost | 7 | 3 | 1538772.00 | ondo-tokenized-assets | 6btaz134wjHkR8sqhAYrtSM6tavftfxnRvnyMd8ondo |
| 55 | usa-rare-earth | usar | 5 | 2 | 1533725.00 | ondo-tokenized-assets | aA1dRckexLmQyppFoWmjKDFjrNFUsZeGzZ7L5xpondo |
| 56 | bloom-energy | be | 7 | 2 | 1520836.00 | ondo-tokenized-assets | bBMTGF7atoCizHMT3KCeqJzqR2gXFSUXr53AEDgondo |
| 57 | openai-pre-ipo | openai | 4 | 3 | 1471012.00 | republic-tokenized-pre-ipo-assets | 8jo8yuaQj2t48rKKUy5V7txxVihDo1Ayb2HvuBwSisS3 |
| 58 | berkshire-hathaway | brk.b | 5 | 1 | 1461477.00 | xstocks-ecosystem | Xs6B6zawENwAbWVi7w92rjazLuAr5Az59qgWKcNb45x |
| 59 | eli-lilly | lly | 9 | 3 | 1383521.27 | ondo-tokenized-assets | eGGxZwNSfuNKRqQLKaz2hc4QkA2mau7skyxPdj7ondo |
| 60 | gamestop | gme | 8 | 2 | 1346132.06 | ondo-tokenized-assets | aznKt8v32CwYMEcTcB4bGTv8DXWStCpHrcCtyy7ondo |
| 61 | exxon-mobil | xom | 6 | 2 | 1265145.00 | ondo-tokenized-assets | qCYD74QnXzd9pzv6pGHQKJVwoibL6sNcPQDnpDiondo |
| 62 | blackberry | bb | 4 | 1 | 1227262.87 | backpack-securities-ecosystem | BBosJLw8ZzoATiEyywiifx7AgmrD2Cm3XjFWbhbRhChy |
| 63 | vertiv | vrt | 6 | 2 | 1172111.00 | ondo-tokenized-assets | MkN2TZSYTFBdMRLf9EVcfhstTwnazH8knd9hpepondo |
| 64 | coherent | cohr | 6 | 3 | 1140323.00 | ondo-tokenized-assets | BXMkru8ded26p71gJ3AMMwJmwZaYYfQjRo8vbZzondo |
| 65 | western-digital | wdc | 8 | 3 | 1109416.00 | ondo-tokenized-assets | FLqH2jB2DZPJP5nnVFAakRKaNTcDZtq71Pnpp6Aondo |
| 66 | shopify | shop | 5 | 2 | 1097274.34 | ondo-tokenized-assets | ivdDracs2s7jCP698dJXKSEQdVrNj9hasJL1Uq1ondo |
| 67 | mara-holdings | mara | 5 | 2 | 1030763.00 | ondo-tokenized-assets | ETCJUmuhs5aY62xgEVWCZ5JR8KPdeXUaJz3LuC5ondo |
| 68 | pdd-holdings | pdd | 5 | 1 | 1007197.00 | ondo-tokenized-assets | PnjETBCLC318DRejo9cMQKAmET9PvW8AEFGWMNtondo |
| 69 | strategy-pp-variable | strc | 5 | 3 | 980167.00 | ondo-tokenized-assets | y6kSRF4i9tfMMjZziPHtQE1PeUS6bWEHTzZMFgXondo |
| 70 | reddit | rddt | 9 | 3 | 929533.00 | ondo-tokenized-assets | HXFrTf9v9NdjGUTnx4sojR3Cf92hoBsQFUxKTN7ondo |
| 71 | qualcomm | qcom | 7 | 2 | 916413.00 | ondo-tokenized-assets | hrmX7MV5hifoaBVjnrdpz698yABxrbBNAcWtWo9ondo |
| 72 | astera-labs | alab | 6 | 2 | 847898.00 | ondo-tokenized-assets | cskxd6aqyqJMYgLZmFYfYecWkjasRJDEtm1QVxsondo |
| 73 | dell | dell | 9 | 3 | 826049.69 | ondo-tokenized-assets | cFDP5SsUBeKrV1RkKHdaofHBSfRW8cBd7DiaPTSLAon |
| 74 | ishares-semiconductor-etf | soxx | 6 | 2 | 794344.00 | ondo-tokenized-assets | EN5pHc1LccUSojxb7kkyQi7v7iJN5RpDq6qz3DHondo |
| 75 | corning | glw | 6 | 2 | 790927.00 | ondo-tokenized-assets | YQzNQh2YSFQ6nh91E8Ja71U6JuZDLap5jJCsELGondo |
| 76 | nokia | nok | 4 | 1 | 779568.00 | ondo-tokenized-assets | amE2ANm5dyG6RTkJHdtzvWcuR8ChBZCEm5Jiqwdondo |
| 77 | jpmorgan-chase | jpm | 6 | 2 | 668878.12 | ondo-tokenized-assets | E5Gczsavxcomqf6Cw1sGCKLabL1xYD2FzKxVoB4ondo |
| 78 | credo-technology-group-holding | crdo | 4 | 1 | 667313.00 | ondo-tokenized-assets | d4Rc6KvP3nQT8zC86Z31zM1DJCSfUD6y424cKnZondo |
| 79 | ast-spacemobile | asts | 7 | 2 | 655723.00 | ondo-tokenized-assets | B6ry9goGNvVbhq7gWHzs3p6emJ1gLaMhu4By9TTondo |
| 80 | paypal | pypl | 8 | 2 | 624043.00 | ondo-tokenized-assets | hM7B3UQTTR81mS27SxDDPzBbjejmo8fnpFjzgv9ondo |
| 81 | seagate | stx | 5 | 1 | 554642.00 | ondo-tokenized-assets | EXtprP1wzrNo2bByrU9JyzqEg2hQMSCVJakeHHYondo |
| 82 | adobe | adbe | 7 | 2 | 536977.00 | ondo-tokenized-assets | 12Rh6JhfW4X5fKP16bbUdb4pcVCKDHFB48x8GG33ondo |
| 83 | arm-holdings-plc | arm | 7 | 2 | 510173.00 | ondo-tokenized-assets | 15SsCZqCsM9fZGhTmP4rdJTPT9WGZKazDSsgeQ8ondo |
| 84 | ishares-gold-trust | iau | 4 | 1 | 481359.00 | ondo-tokenized-assets | M77ZvkZ8zW5udRbuJCbuwSwavRa7bGAZYMTwru8ondo |
| 85 | oklo | oklo | 7 | 2 | 438868.00 | ondo-tokenized-assets | m6oDLvJT7rY7M1TxuLWP3pWmAPg2cCWDQR1NKiEondo |
| 86 | applied-materials | amat | 6 | 2 | 436524.00 | ondo-tokenized-assets | 7eRX747PSbVtGVx3qD5UFdkNM2BfTy86ikUiCMhondo |
| 87 | super-micro-computer | smci | 7 | 2 | 434540.00 | ondo-tokenized-assets | jLca79XzcewRuBZyaJxVxuKpUHcEix1X4CP1RP9ondo |
| 88 | ge-vernova | gev | 6 | 2 | 431185.00 | ondo-tokenized-assets | CgZSv89BL58ybWfWobANKEU8nV9jYfFw23G2DZEondo |
| 89 | salesforce | crm | 9 | 2 | 389920.00 | ondo-tokenized-assets | 7D7ukbcnUNYt7Et5vtsDZhAy28MKu9pkHka1Hp9ondo |
| 90 | ondas-holdings | onds | 4 | 2 | 374607.00 | ondo-tokenized-assets | 7qy1j4Mechfyr6uAST3djH4vk4kiEYC2cjEytXdondo |
| 91 | uber | uber | 7 | 2 | 372996.00 | ondo-tokenized-assets | KJNeFW3kk3ycPjXpC6cbuyckjeYHacc2ekhtAi5ondo |
| 92 | roblox | rblx | 6 | 2 | 372648.98 | backpack-securities-ecosystem | RBLXDGRD64AtRamHMFVcjqne3Ar7NLWtFtYNtsrf1cE |
| 93 | d-wave-quantum | qbts | 7 | 1 | 369474.00 | ondo-tokenized-assets | hqJXutLF6f7DxStrWCrnZDfXzbNTZmvi3KheVi6ondo |
| 94 | robostrategy | bot | 6 | 3 | 368485.00 | backpack-securities-ecosystem | BoTx8y9ynfdxf5ZjWtCoBVkff52qKA82ysaLU8ZM6d8T |
| 95 | mp-materials | mp | 5 | 2 | 358554.00 | ondo-tokenized-assets | XwFm5GiKPVTvPiEbQpdc6vJbFEpsUXRMf6TcSxnondo |
| 96 | chevron | cvx | 6 | 2 | 353579.00 | ondo-tokenized-assets | 7tgKziACteG26VjV5xKufojKxwTgCFyTwmWUmz5ondo |
| 97 | snowflake | snow | 6 | 2 | 351554.00 | ondo-tokenized-assets | JmFLCBwoNvcXy6B2VqABg6m784ubkXpaEx3p7S5ondo |
| 98 | cisco-systems | csco | 8 | 2 | 323914.00 | ondo-tokenized-assets | 7DWcZE1uVc8m2mf9pV8KNov28ET7HsvHkhrhgr9ondo |
| 99 | walmart | wmt | 7 | 2 | 323641.00 | ondo-tokenized-assets | LZddqAqKqJW9oMZSjTxCUmbmzBRQtv9gMkD9hZ3ondo |
| 100 | global-x-copper-miners-etf | copx | 4 | 3 | 313815.00 | ondo-tokenized-assets | X7j77hTmjZJbepkXXBcsEapM8qNgdfihkFj6CZ5ondo |
| 101 | mastercard | ma | 6 | 3 | 311638.00 | ondo-tokenized-assets | EsVHcyRxXFJCLMiuYLWhoDygrNe1BJGpYeZ17X7ondo |
| 102 | unitedhealth | unh | 5 | 2 | 306620.52 | ondo-tokenized-assets | kPBGL8vAwKN3UGmr9cjkM2dU79SC3nzTC9yu7F8ondo |
| 103 | arista-networks | anet | 7 | 2 | 293318.00 | ondo-tokenized-assets | Cq6QtvHpXbJWtFaiMhUDtHy8YVZ95gcD1oZ1cohondo |
| 104 | novo-nordisk | nvo | 5 | 2 | 289341.00 | ondo-tokenized-assets | GeV7S8vjP8qdYZpdGv2Xi6e7MUMCk8NAAp2z7g5ondo |
| 105 | rivian-automotive | rivn | 7 | 3 | 284052.00 | ondo-tokenized-assets | AXRsYFt7TXNQ3DcY6BkvRgPV6VsYMURyDtaeudjondo |
| 106 | boeing | ba | 7 | 3 | 269935.00 | ondo-tokenized-assets | 1YVZ4LGpq8CAhpdpm3mgy7GgPb83gJczCpxLUQ3ondo |
| 107 | lam-research | lrcx | 6 | 2 | 266972.00 | ondo-tokenized-assets | wFJoeEYpKg9oRhyJy6BWTT3J95gmXBLvoeikDQNondo |
| 108 | ionq | ionq | 8 | 2 | 260406.55 | ondo-tokenized-assets | DDZQijTbaSd3Kas1r1bgCnHPayk8vTP8SfZWp5Tondo |
| 109 | vistra | vst | 7 | 2 | 226176.00 | ondo-tokenized-assets | h6MW8GFpfzxFa1JNn6hZNnBF3t4fj9SHAXKy6LXondo |
| 110 | coca-cola | ko | 6 | 2 | 217922.48 | ondo-tokenized-assets | e6G4pfFcrdKxJuZ4YXixRFfMbpMvgXG2Mjcus71ondo |
| 111 | cloudflare | net | 4 | 2 | 200736.74 | ondo-tokenized-assets | ZtAY65FCh3YB9H1wkbjRxxY5nXt9VfuTTz3Mzbuondo |
| 112 | quantum-computing | qubt | 7 | 3 | 197544.92 | backpack-securities-ecosystem | QUBTAD8C9bMU9LvmMNgKPhrmBGbHvxpu6vfWQtThxxw |
| 113 | nike | nke | 7 | 3 | 177876.00 | ondo-tokenized-assets | g646pcdG2Rt5DH9WZzL7VVnVDWCCMTTrnktwE74ondo |
| 114 | intuitive-machines | lunr | 4 | 1 | 158699.31 | ondo-tokenized-assets | DiDWPZ7vQXfpaeQ8BX68XuDYeiQLv7diDxdeUpaondo |
| 115 | disney | dis | 7 | 2 | 157317.00 | ondo-tokenized-assets | mJf1xT3suXtkXBCfZcE9oUUuyxkvSgqYBWiX7v1ondo |
| 116 | freeport-mcmoran | fcx | 4 | 2 | 157207.00 | ondo-tokenized-assets | CY8ttw5rYCT6fFBJwqXofefqa7Ji9E8zfLmhRLmondo |
| 117 | blackrock-inc | blk | 4 | 2 | 156211.00 | ondo-tokenized-assets | 5H1VpMzRuoNtRbPTRCz35ETtEUtnkt8hJuQb9v7ondo |
| 118 | bank-of-america | bac | 6 | 2 | 154559.00 | ondo-tokenized-assets | Wk8gC6iTNp8dqd4ghkJ3h1giiUnyhykwHh7tYWjondo |
| 119 | equinix | eqix | 4 | 2 | 154314.00 | ondo-tokenized-assets | aheEdmuryJU8ymy8LjYheZH5i2BW1UMsfuWQKD2ondo |
| 120 | caterpillar | cat | 5 | 2 | 153281.00 | ondo-tokenized-assets | AErxJJxGbc9cZzZoZepN62BNfg5RXns8tmEc3Zpondo |
| 121 | airbnb | abnb | 5 | 2 | 151486.00 | ondo-tokenized-assets | 128qNYovdGv2YqayErcJgU7gDwbNVX1VuoxbtWz8ondo |
| 122 | intuitive-surgical | isrg | 4 | 2 | 151191.00 | ondo-tokenized-assets | 1MGRpPrkhEsCm2GCWD3rsvEU77xTTLAzfKXeFgFondo |
| 123 | aehr-test-systems | aehr | 4 | 1 | 149214.00 | ondo-tokenized-assets | ZWUSgDGQTQPGJyipzgJKcPhxgZzSBi4q6dqQbgCondo |
| 124 | planet-labs | pl | 4 | 1 | 149201.00 | ondo-tokenized-assets | aq2zXUHqx7Zk6HSJH2GYsNajQJZj9f3dV7gAzfuondo |
| 125 | chipotle | cmg | 6 | 2 | 148868.00 | ondo-tokenized-assets | 5owVsVFSHACQuippFYdLp3qWRobp2EGcwxMmsr6ondo |
| 126 | american-airlines-group | aal | 4 | 1 | 148603.00 | ondo-tokenized-assets | 9wYZetvT8J2ptfsRca5gzLBGvcUug38mp9yT3xaondo |
| 127 | analog-devices | adi | 4 | 2 | 148511.00 | ondo-tokenized-assets | LmTMwmZLNZszn3qpjmnbhfP12U4qWDivaEBwSBSondo |
| 128 | amgen | amgn | 4 | 2 | 147433.00 | ondo-tokenized-assets | SS6AEWhzRrxhL2cXzKKjhFt3rCzmHHGKmFyugDTondo |
| 129 | global-x-uranium-etf | ura | 6 | 3 | 147428.00 | ondo-tokenized-assets | EvzskrQ3vUUkiMGG1DzfSDyG6H2WCMy3v9G8fzzondo |
| 130 | palo-alto-networks | panw | 5 | 2 | 147010.00 | ondo-tokenized-assets | M7hVQomhw4Q2D2op3HvBrZjHu9SryjNvD5haEZ1ondo |
| 131 | constellation-energy | ceg | 5 | 2 | 146692.00 | ondo-tokenized-assets | 7NWHifsBnn9DimUeNnsHdEXkTZhXmJTiXxcCngBondo |
| 132 | american-express | axp | 4 | 2 | 146520.00 | ondo-tokenized-assets | 1WxT6NdK7uqpfXuKpALxL2n3f7Rq61XXeHA8UM4ondo |
| 133 | ciena | cien | 5 | 2 | 145389.00 | ondo-tokenized-assets | cY3kDrNWP6DUZcWSQmA6Y4Nf7q5qS5kZ8zF9iLnondo |
| 134 | intuit | intu | 5 | 2 | 145307.00 | ondo-tokenized-assets | CozoH5HBTyyeYSQxHcWpGzd4Sq5XBaKzBzvTtN3ondo |
| 135 | riot-platforms | riot | 6 | 2 | 144694.00 | ondo-tokenized-assets | i6f3DvZBuLpnGSqS8x6WPeStJ7jNe5KewD6afD5ondo |
| 136 | applied-digital | apld | 7 | 2 | 144083.00 | ondo-tokenized-assets | B6WqvLGXdGqpw7qgxeb5EGiRZEYo2apWpQybjYuondo |
| 137 | general-electric | ge | 5 | 2 | 143942.00 | ondo-tokenized-assets | aTBfDuLRqYHBiG82bHA7DzwjSDTFre2dRtGH3S5ondo |
| 138 | soundhound-ai | soun | 5 | 1 | 143869.00 | ondo-tokenized-assets | vE2qArmjto6VfeMngyGAnzp2ipLYeXsxiARDnnXondo |
| 139 | amkor-technology | amkr | 5 | 2 | 143729.00 | ondo-tokenized-assets | nvvoP8gFyY2aZp6Cxu9Qq4MQqGrMebjtCxWrYfbondo |
| 140 | texas-instruments | txn | 4 | 2 | 143605.00 | ondo-tokenized-assets | 81xLFvCzFaUM3KDxSHC75pXu3RPCeSeCbmGBY8aondo |
| 141 | teradyne | ter | 4 | 2 | 143022.00 | ondo-tokenized-assets | ahvtJqt6pkzjnYTMaCKrvjPQszSKyWraiXKvuWKondo |
| 142 | rigetti-computing | rgti | 6 | 1 | 141833.00 | ondo-tokenized-assets | dwEPNKQab3iwRmjGvZPXhAmws1W5NsQGwuXwi8oondo |
| 143 | sofi-technologies | sofi | 6 | 2 | 140719.00 | ondo-tokenized-assets | mqL8yXQpeSvc7NgrAtLLPtRvUiWyLoG5RWLv16iondo |
| 144 | sharplink-gaming-inc | sbet | 4 | 2 | 140667.00 | ondo-tokenized-assets | iLDu2jjp2i3Uqc2Vm7K7GLiUj3hR4Un49MtD7c4ondo |
| 145 | servicenow | now | 7 | 2 | 140495.00 | ondo-tokenized-assets | G7pTVoSECz5RQWubEnTP7AC83KHUsSyoiqYR1R2ondo |
| 146 | coupang | cpng | 5 | 2 | 139295.00 | ondo-tokenized-assets | NKyzy31w2J7odLb2CW3Ft4fpKXkW3LBt1pvpkVLondo |
| 147 | redwire | rdw | 4 | 1 | 139149.00 | ondo-tokenized-assets | E6KSaqjvqe2HiUpbEweRxLK4RimQddigm95H9Jaondo |
| 148 | nuscale-power | smr | 5 | 2 | 138089.00 | ondo-tokenized-assets | bGy2covWNf5qyzoNdV1pWXuLmFi6Dq927o7JXzWondo |
| 149 | procter-gamble | pg | 5 | 2 | 136039.22 | ondo-tokenized-assets | GZ8v4NdSG7CTRZqHMgNsTPRULeVi8CpdWd9wZY8ondo |
| 150 | starbucks | sbux | 4 | 2 | 122771.00 | ondo-tokenized-assets | iPFqjcZQTNMNXA4kbShbMhfAVD8yr8Uq9UtXMV6ondo |
| 151 | pfizer | pfe | 8 | 3 | 109973.00 | xstocks-ecosystem | XsAtbqkAP1HJxy7hFDeq7ok6yM43DQ9mQ1Rh861X8rw |
| 152 | lockheed | lmt | 6 | 3 | 90380.00 | ondo-tokenized-assets | EoReHwUnGGekbXFHLj5rbCVKiwWqu32GrETMfw4ondo |
| 153 | terawulf | wulf | 8 | 3 | 27350.00 | backpack-securities-ecosystem | WULFeyfrj1VJKD9HhRTcW8R4g5HefUA11HDEdBv2WxD |
| 154 | vanguard-total-stock-market-etf | vti | 4 | 2 | 17322.83 | xstocks-ecosystem | XsssYEQjzxBCFgvYFFNuhJFBeHNdLWYeUSP8F45cDr9 |
| 155 | home-depot | hd | 4 | 2 | 15389.89 | xstocks-ecosystem | XszjVtyhowGjSC5odCqBpW1CtXXwXjYokymrk7fGKD3 |
| 156 | pepsico | pep | 5 | 2 | 14808.79 | xstocks-ecosystem | Xsv99frTRUeornyvCfvhnDesQDWuvns1M852Pez91vF |
| 157 | snap | snap | 6 | 2 | 11827.82 | backpack-securities-ecosystem | SNAPcESrvnH8yUdgeMF6xm1hym9b6hW6s8YeqeHdZFz |

### gold (Gold)

Target: paxos-ecosystem · cohort of 15 issuers, 5 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| comtech-ecosystem | comtech-gold | - | 0.00 | no |
| goldfish-ecosystem | goldfish-gold | - | 0.00 | no |
| japaul-ltd-ecosystem | jp-gold-coin | JPGCPKWfGCEMRraSKhsCcn1qvs7qVaLjmq6ihveXn62 | 0.00 | no |
| kinesis-ecosystem | kinesis-gold | - | 0.00 | no |
| matrixdock-ecosystem | matrixdock-gold | 5aLhp9VnUEKcsdtkfsf2DUgpJfomx7GmYVny24dHUZoB | 0.00 | no |
| midas-labs-ecosystem | goldzip-gold | - | 0.00 | no |
| mks-pamp-ecosystem | gold-token-sa-dgld-tokenized-gold | dg1dmo6NZNagkwB6EAfUeaco6CFXFLRhb1KCrsqXTVz | 0.00 | no |
| paxos-ecosystem | pax-gold | 5GgRAEmv8ZxF2PR5hY72Qs5x1bnQ6UK2RbTPoqJ3wSwW | 330973548.00 | yes |
| pleasing-ecosystem | pleasing-gold | - | 0.00 | no |
| strato-ecosystem | strato-goldst-tokenized-gold | - | 0.00 | no |
| streamex-ecosystem | streamex-gldy | - | 0.00 | no |
| tether-ecosystem | tether-gold | - | 321397952.00 | yes |
| token-teknoloji-a-s-ecosystem | gram-gold | - | 0.00 | no |
| unitas-ecosystem | unitas-gold | - | 0.00 | no |
| vnx-commodities-ag-ecosystem | vnx-gold | 9TPL8droGJ7jThsq4momaoz6uhTcvX2SeMqipoPmNa8R | 0.00 | no |

### nvidia (Nvidia)

Target: xstocks-ecosystem · cohort of 13 issuers, 4 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | nvidia-astock | - | 0.00 | no |
| backpack-securities-ecosystem | nvidia-backpack-securities | NVDAVuiB7hwd3m5Wa1JuHNovPaPG6BH1QNztbKFxNjv | 2274829.93 | yes |
| bstocks-ecosystem | nvidia-bstocks | - | 102086961.00 | yes |
| coinbase-ecosystem | nvidia-coinbase-tokenized-stock | - | 39532670.50 | yes |
| dinari-ecosystem | nvidia-dinari-tokenized-stock | - | 0.00 | no |
| eqx-ecosystem | nvidia-eqx-tokenized-stock | - | 30344.52 | yes |
| ondo-tokenized-assets | nvidia-ondo-tokenized-stock | gEGtLTPNQ7jcg25zTetkbmF7teoDLcrfTnQfmn2ondo | 3185684.00 | yes |
| reality-ecosystem | nvidia-rstock-2 | - | 12190328.00 | yes |
| robinhood-chain-stocks-ecosystem | nvidia-robinhood-tokenized-stock | - | 41754545.00 | yes |
| securitize-ecosystem | nvdia-securitize-tokenized-stock | 6yqHep7MGiy3tTkQv54BkjiATGdVszWZCp36j1VPCsF3 | 0.00 | no |
| st0x-ecosystem | nvidia-st0x-tokenized-stock | - | 0.00 | no |
| stove-ecosystem | nvidia-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | nvidia-xstock | Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh | 19838885.00 | yes |

### direxion-daily-semi-bull-3x-etf (Direxion Daily Semi Bull 3X ETF)

Target: ondo-tokenized-assets · cohort of 7 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | direxion-daily-semiconductor-bull-3x-astock | - | 0.00 | no |
| backpack-securities-ecosystem | direxion-daily-semiconductor-bull-3x-etf-backpack-securities | SoXLRsBe4uEwGPqqXsyaWJe8ecTpf5YMYtFgxwRU88n | 0.00 | no |
| bstocks-ecosystem | semicon-bull-3x-etf-bstocks-tokenized-stock | - | 100319322.00 | yes |
| dinari-ecosystem | direxion-daily-semiconductor-bull-3x-etf-dinari-tokenized-etf | - | 0.00 | no |
| ondo-tokenized-assets | direxion-daily-semi-bull-3x-etf-ondo-tokenized | isRSJECP9yFPv9YejzGUdjzAGHbF2x5DpVeDqAiondo | 258472.00 | yes |
| reality-ecosystem | direxion-daily-semiconductor-bull-3x-shares-etf-rstock | - | 16094861.00 | yes |
| xstocks-ecosystem | direxion-semiconductor-bull-3x-xstock | XsdZDkoMdUb6iKDAKKappuM7C1Q2HmTqC8jNujbfmCu | 0.00 | no |

### anthropic (Anthropic)

Target: xstocks-ecosystem · cohort of 8 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | anthropic-pbc-anchored-tokenized-stock | - | 0.00 | no |
| bstocks-ecosystem | anthropic-bstocks-tokenized-stock | - | 49506095.00 | yes |
| coinbase-ecosystem | anthropic-pbc-coinbase-tokenized-stock | - | 21614207.00 | yes |
| eqx-ecosystem | anthropic-eqx-tokenized-stock | - | 38868.00 | yes |
| ondo-tokenized-assets | anthropic-ondo-tokenized-stock | 5Kz7Xs8iWvEZFBsyAVDVKgEzNc8KTFxE7eX2Q9jondo | 4120214.00 | yes |
| robinhood-chain-stocks-ecosystem | anthropic-pbc-robinhood-token | - | 19307741.00 | yes |
| stove-ecosystem | anthropic-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | anthropic-xstock | XsYzw7XHj8K2WHeoeNQVyevMmzjzXfcJ8tQ4FmdN1DL | 10392093.00 | yes |

### spacex (SpaceX)

Target: backpack-securities-ecosystem · cohort of 13 issuers, 4 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | spacex-anchored-tokenized-stock | - | 0.00 | no |
| backpack-securities-ecosystem | spacex-backpack-securities | SPCXxcqXj6e5dJDVNovHN8744zkbhM2bYudU45BimGb | 15325693.81 | yes |
| bstocks-ecosystem | spacex-bstocks-tokenized-stock | - | 33643462.11 | yes |
| coinbase-ecosystem | spacex-coinbase-tokenized-stock | - | 8570351.66 | yes |
| dinari-ecosystem | space-exploration-technologies-dinari-tokenized-stock | - | 0.00 | no |
| eqx-ecosystem | spacex-eqx-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | spacex-ondo-tokenized-stock | wzAyQTorWyoVXuJKj2x8EqKEGJpS13z6EWE9z5Aondo | 1888036.67 | yes |
| reality-ecosystem | spacex-reality-protocol | - | 1348981.00 | yes |
| robinhood-chain-stocks-ecosystem | spacex-robinhood-tokenized-stock | - | 15354236.26 | yes |
| securitize-ecosystem | space-exploration-technologies-securitize-tokenized-stock | CkZoZ5vu2uuayHzJgavBjARyEeGrTMWMmbbt867jAFrj | 0.00 | no |
| st0x-ecosystem | spacex-st0x-tokenized-stock | - | 0.00 | no |
| stove-ecosystem | spacex-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | spacex-xstocks | Xs3oZwbHvqis4NYcf4YKWmEia2eC84wSiVrcYcTqpH8 | 7019098.00 | yes |

### direxion-daily-semi-bear-3x-etf (Direxion Daily Semi Bear 3X ETF)

Target: ondo-tokenized-assets · cohort of 6 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | direxion-daily-semiconductor-bear-3x-etf-backpack-securities | SoXSQS1y1d8UFUhJVr1WU9yUH5wnmok39GfRjASTnT4 | 0.00 | no |
| bstocks-ecosystem | direxion-semiconductor-bear-3x-etf-bstocks-tokenized-stock | - | 60330950.00 | yes |
| dinari-ecosystem | direxion-daily-semiconductor-bear-3x-etf-dinari-tokenized-etf | - | 0.00 | no |
| ondo-tokenized-assets | direxion-daily-semi-bear-3x-etf-ondo-tokenized | ivnSAcjCqEtWYTKFbqYe8YoqRZqCBfT4BGP5G1nondo | 156537.00 | yes |
| reality-ecosystem | direxion-daily-semiconductor-bear-3x-shares-etf-rstock | - | 0.00 | no |
| xstocks-ecosystem | 3x-short-semiconductor-etf-xstock | XsCucuUESBi3ZjRxmjwUzGYuf6ZrtZDUvK6XhRA4RR3 | 0.00 | no |

### microstrategy (Strategy)

Target: xstocks-ecosystem · cohort of 11 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | strategy-astock | - | 0.00 | no |
| backpack-securities-ecosystem | strategy-backpack-securities | MSTRdWXMeZxdE8osAQy3fA4rvTY5rgummDSMEx6U7Nz | 570931.76 | yes |
| bstocks-ecosystem | strategy-tokenized-bstocks | - | 37879959.00 | yes |
| coinbase-ecosystem | microstrategy-coinbase-tokenized-stock | - | 14630261.43 | yes |
| dinari-ecosystem | strategy-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | microstrategy-ondo-tokenized-stock | FSz4ouiqXpHuGPcpacZfTzbMjScoj5FfzHkiyu2ondo | 1728663.00 | yes |
| reality-ecosystem | microstrategy-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | strategy-inc-robinhood-tokenized-stock | - | 1460656.00 | yes |
| st0x-ecosystem | microstrategy-incorporated-st0x | - | 0.00 | no |
| stove-ecosystem | strategy-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | microstrategy-xstock | XsP7xzNPvEHS1m6qfanPUGjNmdnmsLKEoNAnHjdxxyZ | 3337707.00 | yes |

### sandisk (SanDisk)

Target: backpack-securities-ecosystem · cohort of 9 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | sandisk-astock | - | 0.00 | no |
| backpack-securities-ecosystem | sandisk-backpack-securities | SNDKbwMUQvZhnLnxLduradgLHG5KrPuKwpnrkkGRhfH | 670838.00 | yes |
| bstocks-ecosystem | sandisk-bstocks-tokenized-stock | - | 34236299.00 | yes |
| coinbase-ecosystem | sandisk-coinbase-tokenized-stock | - | 23880871.59 | yes |
| ondo-tokenized-assets | sandisk-ondo-tokenized | EJmUVvDqAdfH5zEohkdS4234bi3c6iunqEMobjmondo | 364480.00 | yes |
| reality-ecosystem | sandisk-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | sandisk-corporation-robinhood-tokenized-stock | - | 238627.00 | yes |
| stove-ecosystem | sandisk-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | sandisk-corporation-xstock | Xswbpc8UqU6e1j9QZEWCjBMjyvz4twqD7PCy6j2e7jj | 0.00 | no |

### alphabet-class-a (Alphabet Class A)

Target: ondo-tokenized-assets · cohort of 12 issuers, 4 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | alphabet-astock | - | 0.00 | no |
| backpack-securities-ecosystem | alphabet-backpack-securities | GooGLMvZtJZXHdNZy95RUrAMCCKxV6ghK3qE5ddBgVm5 | 20036.00 | yes |
| bstocks-ecosystem | alphabet-bstocks-tokenized-stock | - | 17623705.79 | yes |
| coinbase-ecosystem | alphabet-coinbase-tokenized-stock | - | 16211432.89 | yes |
| dinari-ecosystem | alphabet-dinari-tokenized-stock | - | 0.00 | no |
| eqx-ecosystem | alphabet-class-a-eqx-tokenized-stock | - | 22117.00 | yes |
| ondo-tokenized-assets | alphabet-class-a-ondo-tokenized-stock | bbahNA5vT9WJeYft8tALrH1LXWffjwqVoUbqYa1ondo | 5710326.00 | yes |
| reality-ecosystem | alphabet-rstock | - | 2651880.00 | yes |
| robinhood-chain-stocks-ecosystem | alphabet-class-a-robinhood-tokenized-stock | - | 4906935.00 | yes |
| securitize-ecosystem | alphabet-class-a-securitize-tokenized-stock | 2qXFRgxeYUkc19JBAzRvZZReAhVTWFd31m9qM2C3a2GK | 0.00 | no |
| stove-ecosystem | alphabet-a-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | alphabet-xstock | XsCPL9dNWBMvFtTmwcCA5v3xWPSMEBCszbQdiLLq6aN | 3458237.31 | yes |

### micron-technology (Micron Technology)

Target: backpack-securities-ecosystem · cohort of 10 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | micron-technology-astock | - | 0.00 | no |
| backpack-securities-ecosystem | micron-technology-backpack-securities | MUxEsUKSMACyw5fZf68wxf5FLnZVhtU9CwH8uNNGay1 | 7452799.75 | yes |
| bstocks-ecosystem | micron-technology-bstock | - | 26461359.00 | yes |
| coinbase-ecosystem | micron-technology-inc-coinbase-tokenized-stock | - | 8083037.36 | yes |
| eqx-ecosystem | micron-technology-eqx-tokenized-stock | - | 10291.64 | yes |
| ondo-tokenized-assets | micron-technology-ondo-tokenized-stock | Fz9edBpaURPPzpKVRR1A8PENYDEgHqwx5D5th28ondo | 1437495.00 | yes |
| reality-ecosystem | micron-technology-rstock | - | 2063215.00 | yes |
| robinhood-chain-stocks-ecosystem | micron-technology-robinhood-tokenized-stock | - | 2393357.66 | yes |
| stove-ecosystem | micron-technology-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | wrapped-micron-technology-xstock | - | 2034554.00 | yes |

### circle-internet-group (Circle Internet Group)

Target: xstocks-ecosystem · cohort of 11 issuers, 4 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | circle-astock | - | 0.00 | no |
| backpack-securities-ecosystem | circle-internet-group-backpack-securities | CRCL4kkDNmBCRjfrKJGqSnx7UsboEnjFpTTEvs5KmNmi | 0.00 | no |
| bstocks-ecosystem | circle-internet-group-bstock | - | 27546528.00 | yes |
| coinbase-ecosystem | circle-internet-group-inc-coinbase-tokenized-stock | - | 326982.70 | yes |
| dinari-ecosystem | circle-internet-group-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | circle-internet-group-ondo-tokenized-stock | 6xHEyem9hmkGtVq6XGCiQUGpPsHBaoYuYdFNZa5ondo | 1802356.00 | yes |
| reality-ecosystem | circle-rstock-2 | - | 29130.00 | yes |
| robinhood-chain-stocks-ecosystem | circle-internet-group-robinhood-tokenized-stock | - | 1441816.00 | yes |
| securitize-ecosystem | circle-internet-group-securitize-tokenized-stock | 8NxJNxfZKW2ST1ZmNbthRoHbXB9yB4Gi7V7vVV3KH38h | 0.00 | no |
| stove-ecosystem | circle-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | circle-xstock | XsueG8BtpquVJX9LVLLEGuViXUungE6WmK5YZ3p3bd1 | 12691928.00 | yes |

### invesco-qqq-etf (Invesco QQQ ETF)

Target: ondo-tokenized-assets · cohort of 9 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | invesco-qqq-astock | - | 0.00 | no |
| backpack-securities-ecosystem | invesco-qqq-trust-backpack-securities | QQQvDYxG7g11Rr4rnaJqDddmP9ocH74YhE3mDaG37R9 | 99846.00 | yes |
| bstocks-ecosystem | invesco-qqq-trust-bstocks-tokenized-stock | - | 27127677.00 | yes |
| dinari-ecosystem | invesco-qqq-trust-series-1-dinari-tokenized-etf | - | 0.00 | no |
| eqx-ecosystem | invesco-qqq-trust-eqx-tokenized-etf | - | 0.00 | no |
| ondo-tokenized-assets | invesco-qqq-etf-ondo-tokenized-etf | HrYNm6jTQ71LoFphjVKBTdAE4uja7WsmLG8VxB8ondo | 1824307.00 | yes |
| reality-ecosystem | invesco-qqq-rstock | - | 1820072.00 | yes |
| robinhood-chain-stocks-ecosystem | invesco-qqq-robinhood-tokenized-stock | - | 8418607.00 | yes |
| xstocks-ecosystem | wrapped-nasdaq-xstock | - | 3479428.00 | yes |

### spdr-s-p-500-etf-trust (SPDR S&P 500 ETF Trust)

Target: xstocks-ecosystem · cohort of 9 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | spdr-s-p-500-astock | - | 0.00 | no |
| backpack-securities-ecosystem | state-street-spdr-s-p-500-etf-trust-backpack-securities | SPYBo66VJPFjh1pXMb9Le53kDYWTK1zzYVDeVRWtsbi | 114954.00 | yes |
| bstocks-ecosystem | spy-bstocks-tokenized-stock | - | 5508136.00 | yes |
| dinari-ecosystem | state-street-spdr-s-p-500-etf-trust-dinari-tokenized-etf | - | 0.00 | no |
| eqx-ecosystem | spdr-s-p-500-etf-trust-eqx-tokenized-etf | - | 0.00 | no |
| ondo-tokenized-assets | spdr-s-p-500-etf-ondo-tokenized-etf | k18WJUULWheRkSpSquYGdNNmtuE2Vbw1hpuUi92ondo | 1460095.00 | yes |
| reality-ecosystem | spdr-s-p-500-etf-rstock | - | 837143.00 | yes |
| robinhood-chain-stocks-ecosystem | spdr-s-p-500-etf-trust-robinhood-tokenized-stock | - | 26521859.00 | yes |
| xstocks-ecosystem | sp500-xstock | XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W | 5942662.38 | yes |

### tesla (Tesla)

Target: xstocks-ecosystem · cohort of 12 issuers, 4 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | tesla-astock | - | 0.00 | no |
| backpack-securities-ecosystem | tesla-backpack-securities | TSLAqBbv4CNCnzWFeB7LmydAyEiNMJtve7DYKLpdK4S | 1157470.53 | yes |
| bstocks-ecosystem | tesla-bstocks-tokenized-stock | - | 8154318.00 | yes |
| coinbase-ecosystem | tesla-coinbase-tokenized-stocks | - | 5245434.39 | yes |
| dinari-ecosystem | tesla-dinari-tokenized-stock | - | 0.00 | no |
| eqx-ecosystem | tesla-eqx-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | tesla-ondo-tokenized-stock | KeGv7bsfR4MheC1CkmnAVceoApjrkvBhHYjWb67ondo | 2705506.62 | yes |
| reality-ecosystem | tesla-rstock-2 | - | 919649.00 | yes |
| robinhood-chain-stocks-ecosystem | tesla-robinhood-tokenized-stock | - | 2432821.65 | yes |
| securitize-ecosystem | tesla-securitize-tokenized-stock | HMgreFGFGZswE8L2zF2hNeWaSunwFAV93gWiTB9tjFUv | 0.00 | no |
| stove-ecosystem | tesla-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | tesla-xstock | XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB | 14090617.00 | yes |

### coinbase (Coinbase)

Target: xstocks-ecosystem · cohort of 10 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | coinbase-global-astock | - | 0.00 | no |
| backpack-securities-ecosystem | coinbase-global-backpack-securities | CoiNzDC8qN2NiBy4ExBPHyVRFNq8J3Pvubq4HurSiVNq | 0.00 | no |
| bstocks-ecosystem | coinbase-bstocks-tokenized-stock | - | 6661444.00 | yes |
| dinari-ecosystem | coinbase-global-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | coinbase-ondo-tokenized-stock | 5u6KDiNJXxX4rGMfYT4BApZQC5CuDNrG6MHkwp1ondo | 1450656.00 | yes |
| reality-ecosystem | coinbase-rstock | - | 1849179.00 | yes |
| robinhood-chain-stocks-ecosystem | coinbase-robinhood-tokenized-stock | - | 124318.00 | yes |
| st0x-ecosystem | coinbase-global-inc-st0x | - | 18684.85 | yes |
| stove-ecosystem | coinbase-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | coinbase-xstock | Xs7ZdzSHLU9ftNJsii5fCeJhoRWSC32SQGzGQtePxNu | 15011356.00 | yes |

### meta-platforms (Meta Platforms)

Target: xstocks-ecosystem · cohort of 12 issuers, 4 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | meta-astock | - | 0.00 | no |
| backpack-securities-ecosystem | meta-platforms-backpack-securities | METAaH6MMZZgy2CTEJq3QdNi7AFVTV3NxHFBfFgLEDd | 533365.00 | yes |
| bstocks-ecosystem | meta-platforms-bstocks-tokenized-stock | - | 1530941.00 | yes |
| coinbase-ecosystem | meta-coinbase-tokenized-stock | - | 10699357.81 | yes |
| dinari-ecosystem | meta-platforms-dinari-tokenized-stock | - | 0.00 | no |
| eqx-ecosystem | meta-platforms-eqx-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | meta-platforms-ondo-tokenized-stock | fDxs5y12E7x7jBwCKBXGqt71uJmCWsAQ3Srkte6ondo | 1805643.00 | yes |
| reality-ecosystem | meta-platforms-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | meta-platforms-robinhood-tokenized-stock | - | 5722443.00 | yes |
| securitize-ecosystem | meta-platforms-securitize-tokenized-stock | 3jVWyof7Ks14Kpd4GmKk6c8ktErxPMEwD9XR2VfJKeu1 | 0.00 | no |
| stove-ecosystem | meta-platforms-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | meta-xstock | Xsa62P5mvPszXL1krVUnU5ar38bBSVcWAB6fmPCo5Zu | 3742190.27 | yes |

### sk-hynix (SK Hynix - ADR)

Target: backpack-securities-ecosystem · cohort of 9 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | sk-hynix-anchored-tokenized-stock | - | 0.00 | no |
| backpack-securities-ecosystem | sk-hynix-backpack-securities | SKHYhSjuRWHgikq8eRKbtBbpABgJSkd7ytQV14i9EQ3 | 4639137.00 | yes |
| bstocks-ecosystem | sk-hynix-bstocks-tokenized-stock | - | 13185236.28 | yes |
| coinbase-ecosystem | sk-hynix-inc-coinbase-tokenized-stock | - | 402695.00 | yes |
| ondo-tokenized-assets | sk-hynix-ondo-tokenized | Huyb2fyDDjSuDKCRWsN9ci2rmcgPo6NFiLbx9ZDondo | 795226.00 | yes |
| reality-ecosystem | sk-hynix-rstock | - | 2088657.00 | yes |
| robinhood-chain-stocks-ecosystem | sk-hynix-robinhood-token | - | 45468.00 | yes |
| st0x-ecosystem | sk-hynix-st0x-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | wrapped-sk-hynix-xstock | - | 2196397.00 | yes |

### amazon (Amazon)

Target: xstocks-ecosystem · cohort of 12 issuers, 4 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | amazon-astock | - | 0.00 | no |
| backpack-securities-ecosystem | amazon-backpack-securities | AMZNw7cwU9L9c7ewZXxTws2PwQYxBGm2Rxg3FLDBJz9B | 122673.00 | yes |
| bstocks-ecosystem | amazon-bstocks-tokenized-stock | - | 2709811.00 | yes |
| coinbase-ecosystem | amazon-coinbase-tokenized-stock | - | 11549024.00 | yes |
| dinari-ecosystem | amazon-dinari-tokenized-stock | - | 0.00 | no |
| eqx-ecosystem | amazon-eqx-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | amazon-ondo-tokenized-stock | 14Tqdo8V1FhzKsE3W2pFsZCzYPQxxupXRcqw9jv6ondo | 1536976.00 | yes |
| reality-ecosystem | amazon-rstock | - | 125972.00 | yes |
| robinhood-chain-stocks-ecosystem | amazon-robinhood-tokenized-stock | - | 1228038.00 | yes |
| securitize-ecosystem | amazon-securitize-tokenized-stock | 8kVtvtb8cj512xeweEchkNVUccvcXq2Yo7CvDPZpytBP | 0.00 | no |
| stove-ecosystem | amazon-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | amazon-xstock | Xs3eBt7uRfJX8QUs4suhyU8p2M6DoUDrJyWBa8LLZsg | 4702627.00 | yes |

### proshares-ultrapro-qqq (ProShares UltraPro QQQ)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | proshares-ultrapro-qqq-astock | - | 0.00 | no |
| bstocks-ecosystem | proshares-ultrapro-qqq-bstocks-tokenized-stock | - | 18807804.00 | yes |
| dinari-ecosystem | proshares-ultrapro-qqq-dinari-tokenized-etf | - | 0.00 | no |
| ondo-tokenized-assets | proshares-ultrapro-qqq-ondo-tokenized | 14W1itEkV7k1W819mLSknFTaMmkCtPokbF2tRkPUondo | 817601.00 | yes |
| reality-ecosystem | proshares-ultrapro-qqq-etf-rstock | - | 0.00 | no |
| xstocks-ecosystem | tqqq-xstock | XsjQP3iMAaQ3kQScQKthQpx9ALRbjKAjQtHg6TFomoc | 0.00 | no |

### apple (Apple)

Target: xstocks-ecosystem · cohort of 12 issuers, 4 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | apple-astock | - | 0.00 | no |
| backpack-securities-ecosystem | apple-backpack-securities | AAPLEDt8RpzPgXyhvFzkMBofvFSQw9gpeMCoUdPdLnB8 | 29465.00 | yes |
| bstocks-ecosystem | apple-bstocks-tokenized-stock | - | 2257050.00 | yes |
| coinbase-ecosystem | apple-coinbase-tokenized-stock | - | 6245121.97 | yes |
| dinari-ecosystem | apple-dinari-tokenized-stock | - | 0.00 | no |
| eqx-ecosystem | apple-eqx-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | apple-ondo-tokenized-stock | 123mYEnRLM2LLYsJW3K6oyYh8uP1fngj732iG638ondo | 1335669.00 | yes |
| reality-ecosystem | apple-reality-protocol | - | 61175.79 | yes |
| robinhood-chain-stocks-ecosystem | apple-robinhood-tokenized-stock | - | 2201995.00 | yes |
| securitize-ecosystem | apple-securitize-tokenized-stock | 3J7XcwApkHKUKnNL6bbrA5pmFhCKZ3RB9VG63aAukBzD | 0.00 | no |
| stove-ecosystem | apple-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | apple-xstock | XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp | 6316953.00 | yes |

### robinhood-markets (Robinhood Markets)

Target: xstocks-ecosystem · cohort of 9 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | robinhood-astock | - | 0.00 | no |
| backpack-securities-ecosystem | robinhood-markets-backpack-securities | HooDYv5RewLRiMLnEVq3VJqdqxhuE6c5eYvqejMC3e9A | 134111.23 | yes |
| bstocks-ecosystem | robinhood-bstocks-tokenized-stock | - | 2698257.00 | yes |
| coinbase-ecosystem | robinhood-markets-inc-coinbase-tokenized-stock | - | 1980328.00 | yes |
| dinari-ecosystem | robinhood-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | robinhood-markets-ondo-tokenized-stock | BVdXGvmgi6A9oAiwWvBvP76fyTqcCNRJMM7zMN6ondo | 866323.00 | yes |
| reality-ecosystem | robinhood-rstock | - | 0.00 | no |
| stove-ecosystem | robinhood-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | robinhood-xstock | XsvNBAYkrDRNhA7wPHQfX3ZUXZyZLdnCQDfHZ56bzpg | 9845506.00 | yes |

### intel (Intel)

Target: ondo-tokenized-assets · cohort of 10 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | intel-astock | - | 0.00 | no |
| backpack-securities-ecosystem | intel-backpack-securities | iNTCy1qTsUEZQe3DSocLz1ZXXai34Gdw8THQh5rxFaF | 132820.96 | yes |
| bstocks-ecosystem | intel-tokenized-bstocks | - | 11453426.00 | yes |
| coinbase-ecosystem | intel-corporation-coinbase-tokenized-stock | - | 585253.00 | yes |
| dinari-ecosystem | intel-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | intel-ondo-tokenized-stock | cJpUMp5R7rZ6fGeLHbHhrRuJzK9mkyKDjZqNpT3ondo | 433024.00 | yes |
| reality-ecosystem | intel-rstock | - | 616181.00 | yes |
| robinhood-chain-stocks-ecosystem | intel-robinhood-tokenized-stock | - | 1014770.66 | yes |
| stove-ecosystem | intel-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | intel-xstock | XshPgPdXFRWB8tP1j82rebb2Q9rPgGX37RuqzohmArM | 151297.00 | yes |

### nebius-group (Nebius Group)

Target: ondo-tokenized-assets · cohort of 7 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | nebius-group-astock | - | 0.00 | no |
| backpack-securities-ecosystem | nebius-group-n-v-backpack-securities | NBiSF3UaVUFtRzHwAfxyHsBCAZWGEKnMpewAE4oh7BG | 85912.00 | yes |
| bstocks-ecosystem | nebius-bstocks-tokenized-stock | - | 12856714.00 | yes |
| ondo-tokenized-assets | nebius-group-ondo-tokenized | DiRshqNDE68bWbGdLHm1GwQ76MvWQG3af6w1NdQondo | 997037.00 | yes |
| reality-ecosystem | nebius-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | nebius-group-robinhood-tokenized-stock | - | 32161.00 | yes |
| xstocks-ecosystem | nebius-xstock | Xsii5eERa2sKFyTHQqdYxpxL5xoUSLVurzHeqBEMBho | 0.00 | no |

### amd (Advanced Micro Devices)

Target: ondo-tokenized-assets · cohort of 10 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | advanced-micro-devices-astock | - | 0.00 | no |
| backpack-securities-ecosystem | advanced-micro-devices-backpack-securities | AMD8XwJXgQ9WV45Wyj9yFLejxzf2J6VM1PJY8bJEjeES | 200542.00 | yes |
| bstocks-ecosystem | advanced-micro-devices-bstocks-tokenized-stock | - | 2631790.00 | yes |
| coinbase-ecosystem | advanced-micro-devices-inc-coinbase-tokenized-stock | - | 4478265.18 | yes |
| dinari-ecosystem | advanced-micro-devices-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | amd-ondo-tokenized-stock | 14diAn5z8kjrKwSC8WLqvBqqe5YmihJhjxRxd8Z6ondo | 1742214.20 | yes |
| reality-ecosystem | advanced-micro-devices-rstock | - | 401231.00 | yes |
| robinhood-chain-stocks-ecosystem | amd-robinhood-tokenized-stock | - | 984261.00 | yes |
| stove-ecosystem | advanced-micro-devices-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | amd-xstock | XsXcJ6GZ9kVnjqGsjBnktRcuwMBmvKWh8S93RefZ1rF | 752109.00 | yes |

### microsoft (Microsoft)

Target: ondo-tokenized-assets · cohort of 11 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | microsoft-astock | - | 0.00 | no |
| bstocks-ecosystem | microsoft-bstocks-tokenized-stock | - | 1428491.37 | yes |
| coinbase-ecosystem | microsoft-coinbase-tokenized-stock | - | 4475715.00 | yes |
| dinari-ecosystem | microsoft-dinari-tokenized-stock | - | 0.00 | no |
| eqx-ecosystem | microsoft-eqx-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | microsoft-ondo-tokenized-stock | FRmH6iRkMr33DLG6zVLR7EM4LojBFAuq6NtFzG6ondo | 1378442.00 | yes |
| reality-ecosystem | microsoft-rstock | - | 901296.00 | yes |
| robinhood-chain-stocks-ecosystem | microsoft-robinhood-tokenized-stock | - | 295254.61 | yes |
| securitize-ecosystem | microsoft-securitize-tokenized-stock | 6V4gLu7aC63e6CTEJXu71wtx5FMrZ3FQoST7UXXqgPuQ | 0.00 | no |
| stove-ecosystem | microsoft-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | microsoft-xstock | XspzcW1PRtgf6Wj92HCiZdjzKCyFekVD8P5Ueh3dRMX | 427799.00 | yes |

### bitmine-immersion-technologies (BitMine Immersion Technologies)

Target: ondo-tokenized-assets · cohort of 7 issuers, 1 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | bitmine-immersion-technologies-bstocks-tokenized-stock | - | 5641227.33 | yes |
| coinbase-ecosystem | bitmine-immersion-technologies-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | bitmine-immersion-technologies-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | bitmine-immersion-technologies-ondo-tokenized-stocks | MYXqkDYbzr7vjXAz2BapR4AiYRXzoikGirrLoRzondo | 457880.00 | yes |
| reality-ecosystem | bitmine-immersion-technologies-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | bitmine-immersion-technologies-inc-robinhood-token | - | 113967.00 | yes |
| xstocks-ecosystem | wrapped-bitmine-xstock | - | 703021.00 | yes |

### oracle (Oracle)

Target: ondo-tokenized-assets · cohort of 8 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | oracle-bstocks-tokenized-stock | - | 2311937.00 | yes |
| coinbase-ecosystem | oracle-corporation-coinbase-tokenized-stock | - | 3744326.00 | yes |
| dinari-ecosystem | oracle-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | oracle-ondo-tokenized-stock | GmDADFpfwjfzZq9MfCafMDTS69MgVjtzD7Fd9a4ondo | 657813.00 | yes |
| reality-ecosystem | oracle-rstock | - | 85129.00 | yes |
| robinhood-chain-stocks-ecosystem | oracle-robinhood-tokenized-stock | - | 13603.77 | yes |
| stove-ecosystem | oracle-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | oracle-xstock | XsjFwUPiLofddX5cWFHW35GCbXcSu1BCUGfxoQAQjeL | 0.00 | no |

### ishares-msci-south-korea-etf (iShares MSCI South Korea ETF)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | ishares-msci-south-korea-astock | - | 0.00 | no |
| bstocks-ecosystem | ishares-msci-south-korea-etf-bstocks-tokenized-stock | - | 6383168.00 | yes |
| ondo-tokenized-assets | ishares-msci-south-korea-etf-ondo-tokenized | C8pSaSgjkiTWixS3GM6Hxd6HKnKrgAbY9WDgfVeondo | 154155.00 | yes |
| reality-ecosystem | ishares-msci-south-korea-etf-rstock | - | 77252.00 | yes |
| robinhood-chain-stocks-ecosystem | ishares-msci-south-korea-fund-robinhood-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | ishares-msci-south-korea-xstock | XswenHXJtDWYMh89uRYx2tZcABxwXSn7j3jidDPS1Yo | 0.00 | no |

### roundhill-memory-etf (Roundhill Memory ETF)

Target: ondo-tokenized-assets · cohort of 7 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | roundhill-memory-etf-astock | - | 0.00 | no |
| backpack-securities-ecosystem | roundhill-memory-etf-backpack-securities | DRAMjSWR7HRfJKjRkvQWYL2bcaejaVhuxEcjf4pAY4Cw | 244053.67 | yes |
| bstocks-ecosystem | roundhill-memory-etf-bstocks-tokenized-stock | - | 2830900.00 | yes |
| ondo-tokenized-assets | roundhill-memory-etf-ondo-tokenized | oXeD5ZesXfJQ3mxtuZdMaccUsWrE8r1SnpYRP2Bondo | 276277.00 | yes |
| reality-ecosystem | roundhill-memory-etf-rstock | - | 3174051.00 | yes |
| st0x-ecosystem | roundhill-memory-etf-st0x-tokenized-etf | - | 0.00 | no |
| xstocks-ecosystem | storage-etf-roundhill-xstock | XsESMQjWyDczCfiJ3QDjZEiaKwp1uXYp3TMZ6viuLcm | 0.00 | no |

### spdr-gold-shares (SPDR Gold Shares)

Target: xstocks-ecosystem · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | spdr-gold-shares-astock | - | 0.00 | no |
| dinari-ecosystem | spdr-gold-trust-dinari-tokenized-etf | - | 0.00 | no |
| ondo-tokenized-assets | spdr-gold-shares-ondo-tokenized | hWfiw4mcxT8rnNFkk6fsCQSxoxgZ9yVhB6tyeVcondo | 1068190.00 | yes |
| reality-ecosystem | spdr-gold-shares-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | spdr-gold-shares-robinhood-token | - | 2831599.00 | yes |
| xstocks-ecosystem | gold-xstock | Xsv9hRk1z5ystj9MhnA7Lq4vjSsLwzL2nxrwmwtD3re | 2514941.00 | yes |

### take-two-interactive-software (Take-Two Interactive Software)

Target: backpack-securities-ecosystem · cohort of 7 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | take-two-interactive-software-backpack-securities | TTWofwAge91oFhZs7kpQdyrVRkmevgM88xijGvQFbKo | 2551529.00 | yes |
| bstocks-ecosystem | take-two-interactive-software-bstocks-tokenized-stock | - | 45378.00 | yes |
| coinbase-ecosystem | take-two-interactive-software-inc-coinbase-tokenized-stock | - | 2401975.00 | yes |
| ondo-tokenized-assets | take-two-interactive-software-ondo-tokenized-stock | MM2WKTU2eNP2pwafKAhcPhWXjcPqrNtTodcND4Yondo | 157096.00 | yes |
| reality-ecosystem | take-two-interactive-software-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | take-two-interactive-software-robinhood-tokenized-stock | - | 390079.71 | yes |
| xstocks-ecosystem | take-two-interactive-software-xstock | XssvmC28hqLgtT5kf8R8eAv3mejy4XftJ6MXB8QywTa | 0.00 | no |

### moderna (Moderna)

Target: ondo-tokenized-assets · cohort of 9 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | moderna-inc-astock | - | 0.00 | no |
| backpack-securities-ecosystem | moderna-backpack-securities | MRNAzXzhNcaEXJPibHEn8cd4vyekCDiivTyEwswLUCT | 30032.33 | yes |
| bstocks-ecosystem | moderna-bstocks-tokenized-stock | - | 4692839.00 | yes |
| coinbase-ecosystem | moderna-inc-coinbase-tokenized-stock | - | 113488.00 | yes |
| ondo-tokenized-assets | moderna-ondo-tokenized | 14VP7DvCAdBCc5XGNZkPt6zhtPzJrWWS64Koxtxyondo | 142659.00 | yes |
| reality-ecosystem | moderna-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | moderna-inc-robinhood-token | - | 265001.00 | yes |
| stove-ecosystem | moderna-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | moderna-xstock | XsViHjyRbiSBskjizb1gszGTmZqtAH8TuqwJ7sB5AcP | 0.00 | no |

### palantir-technologies (Palantir Technologies)

Target: ondo-tokenized-assets · cohort of 11 issuers, 4 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | palantir-astock | - | 0.00 | no |
| backpack-securities-ecosystem | palantir-technologies-backpack-securities | PLTRu9F7TDWqMePPuRSopGFm2tQbrYtiJsFpHQJjafF | 0.00 | no |
| bstocks-ecosystem | palantir-technologies-bstocks-tokenized-stock | - | 832443.00 | yes |
| coinbase-ecosystem | palantir-coinbase-tokenized-stock | - | 1442430.00 | yes |
| dinari-ecosystem | palantir-technologies-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | palantir-technologies-ondo-tokenized-stock | HfsnTS5qtdStwec9DfBrunRqnAMYMMz1kjv9Hu9ondo | 1948169.00 | yes |
| reality-ecosystem | palantir-rstock | - | 110051.00 | yes |
| robinhood-chain-stocks-ecosystem | palantir-technologies-robinhood-tokenized-stock | - | 587158.68 | yes |
| securitize-ecosystem | palantir-securitize-tokenized-stock | hRhNSeHmMDuUntu44WSu5D25gy8R35ctw3UG3HeCHKi | 0.00 | no |
| stove-ecosystem | palantir-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | palantir-xstock | XsoBhf2ufR8fTyNSjqfU71DYGaE6Z3SUGAidpzriAA4 | 115398.89 | yes |

### broadcom (Broadcom)

Target: ondo-tokenized-assets · cohort of 10 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | broadcom-astock | - | 0.00 | no |
| backpack-securities-ecosystem | broadcom-backpack-securities | AVGoo4BQGsEfAmu4HU2deZTaTmLoqB3q3EzKXqAANGYD | 0.00 | no |
| bstocks-ecosystem | broadcom-bstocks-tokenized-stock | - | 1478106.00 | yes |
| coinbase-ecosystem | broadcom-inc-coinbase-tokenized-stock | - | 634805.00 | yes |
| dinari-ecosystem | broadcom-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | broadcom-ondo-tokenized-stock | 1FWZtdWN7y38BSXGzbs8D6Shk88oL9atDNgbVz9ondo | 2354212.00 | yes |
| reality-ecosystem | broadcom-rstock | - | 242688.00 | yes |
| robinhood-chain-stocks-ecosystem | broadcom-robinhood-tokenized-stock | - | 81435.00 | yes |
| stove-ecosystem | broadcom-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | broadcom-xstock | XsgSaSvNSqLTtFuyWPBhK9196Xb9Bbdyjj4fH3cPJGo | 146761.00 | yes |

### axt (AXT)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | axt-bstocks-tokenized-stock | - | 3835444.00 | yes |
| coinbase-ecosystem | axt-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | axt-ondo-tokenized | Z1K14ngynqmrmfRSC2dRZGs1ghmnDKiiahjaM2condo | 152169.00 | yes |
| reality-ecosystem | axt-inc-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | axt-inc-robinhood-token | - | 0.00 | no |
| xstocks-ecosystem | axt-xstock | XswiwGt897dzZU8eHoojgUu2ka34brmPGvWeVHcHho9 | 0.00 | no |

### netflix (Netflix)

Target: ondo-tokenized-assets · cohort of 8 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | netflix-bstocks-tokenized-stock | - | 1045236.00 | yes |
| coinbase-ecosystem | netflix-inc-coinbase-tokenized-stock | - | 1192623.00 | yes |
| dinari-ecosystem | netflix-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | netflix-ondo-tokenized-stock | g4KnPrxPLeeKkwvDmZFMtYQPM64eHeShbD55vK6ondo | 1218358.00 | yes |
| reality-ecosystem | netflix-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | netflix-robinhood-tokenized-stock | - | 27742.00 | yes |
| securitize-ecosystem | netflix-securitize-tokenized-stock | 3i57nfnGeTccVgPfNG2PGAkdH7Mfs81mG2CwijtBTbcX | 0.00 | no |
| xstocks-ecosystem | netflix-xstock | XsEH7wWfJJu2ZT3UCFeVfALnVA6CP5ur7Ee11KmzVpL | 78812.00 | yes |

### alibaba (Alibaba - ADR)

Target: ondo-tokenized-assets · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | alibaba-group-holding-backpack-securities | BABANGA4JE7Kkam4nTrALAwAVgsNJUuFJnnkF7S16BZp | 97257.00 | yes |
| bstocks-ecosystem | alibaba-bstocks-tokenized-stock | - | 2191339.00 | yes |
| dinari-ecosystem | alibaba-group-holding-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | alibaba-ondo-tokenized-stock | 1zvb9ELBFShBCWKEk5jRTJAaPAwtVt7quEXx1X4ondo | 1040995.00 | yes |
| reality-ecosystem | alibaba-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | alibaba-robinhood-tokenized-stock | - | 15034.67 | yes |
| st0x-ecosystem | alibaba-st0x-tokenized-stock | - | 0.00 | no |

### lumentum (Lumentum)

Target: ondo-tokenized-assets · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | lumentum-holdings-bstocks-tokenized-stock | - | 2981046.00 | yes |
| coinbase-ecosystem | lumentum-holdings-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | lumentum-holdings-ondo-tokenized | YrquZHx3f6sXsnZZAQiVsyQfvHwLmn2XTkDiZ1uondo | 174149.00 | yes |
| reality-ecosystem | lumentum-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | lumentum-robinhood-tokenized-stock | - | 0.00 | no |
| stove-ecosystem | lumentum-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | lumentum-holdings-inc-xstock | XsexQ9qqNbDkLE6XwCN9ceVhLo8Lxc7UheVR6eBkKyo | 0.00 | no |

### hims-hers-health (Hims & Hers Health)

Target: ondo-tokenized-assets · cohort of 9 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | hims-hers-health-backpack-securities | HiMSSzzwkZkrXJ4PGVJRdtfLaANeAztjjcgk5Dxe7Lwx | 128873.04 | yes |
| bstocks-ecosystem | hims-hers-bstocks-tokenized-stock | - | 239770.00 | yes |
| coinbase-ecosystem | hims-hers-health-inc-coinbase-tokenized-stock | - | 1746348.00 | yes |
| dinari-ecosystem | hims-hers-health-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | hims-hers-health-ondo-tokenized-stock | bdh3njeo19d2TBLAKTGvCWdSoArfVw8uZBAJHY4ondo | 391205.00 | yes |
| reality-ecosystem | hims-hers-health-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | hims-hers-health-inc-robinhood-token | - | 530930.00 | yes |
| stove-ecosystem | hims-hers-health-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | hims-hers-xstock | XsprHSJzwz3qmHcEf7j7WcUk6hMUL4sPLuAdWaSY1oh | 0.00 | no |

### cerebras-systems (Cerebras Systems)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | cerebras-bstocks-tokenized-stock | - | 2528407.00 | yes |
| ondo-tokenized-assets | cerebras-systems-ondo-tokenized | c7KEKjzaTQYpTrHM2db8yq3bikPpcXrHgBV8Qcgondo | 465278.00 | yes |
| reality-ecosystem | cerebras-systems-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | cerebras-systems-robinhood-tokenized-stock | - | 0.00 | no |
| stove-ecosystem | cerebras-systems-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | cerebras-systems-xstock | Xstq9oUsBPd8LSyivHhnt8P8t9xK5RYoM9P6izLczvm | 0.00 | no |

### mcdonald-s (McDonald's)

Target: xstocks-ecosystem · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | mcdonald-s-corporation-coinbase-tokenized-stock | - | 33727.00 | yes |
| dinari-ecosystem | mcdonald-s-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | mcdonald-s-ondo-tokenized-stock | EUbJjmDt8JA222M91bVLZs211siZ2jzbFArH9N3ondo | 272811.00 | yes |
| reality-ecosystem | mcdonald-s-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | mcdonald-s-corporation-robinhood-token | - | 0.00 | no |
| st0x-ecosystem | mcdonald-s-st0x-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | mcdonald-s-xstock | XsqE9cRRpzxcGKDXj1BJ7Xmg4GRhZoyY1KpmGSxAWT2 | 2595147.00 | yes |

### iren (IREN)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | iren-limited-bstocks-tokenized-stock | - | 1238287.00 | yes |
| dinari-ecosystem | iren-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | iren-ondo-tokenized-stock | 13QHuepdhtJ3urNsV9i1hdL8nQoca2G7ZaLzb5FYondo | 1070486.00 | yes |
| reality-ecosystem | iren-rstock | - | 351165.00 | yes |
| robinhood-chain-stocks-ecosystem | iren-limited-robinhood-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | iren-xstock | Xshh1dRsnxatP45yBfrzU9MrvrFCvxHQGTrWjgdA81E | 0.00 | no |

### applied-optoelectronics (Applied Optoelectronics)

Target: ondo-tokenized-assets · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | applied-optoelectronics-bstocks-tokenized-stock | - | 2016552.00 | yes |
| coinbase-ecosystem | applied-optoelectronics-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | applied-optoelectronics-ondo-tokenized | YuFZvc8JCN3a6BUAqwnbY4AnhuVEXD4V7QnBTmwondo | 356527.00 | yes |
| reality-ecosystem | applied-optoelectronics-rstock | - | 173079.00 | yes |
| robinhood-chain-stocks-ecosystem | applied-optoelectronics-robinhood-tokenized-stock | - | 0.00 | no |
| stove-ecosystem | applied-optoelectronics-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | applied-optoelectronics-xstock | XsGHwSbPaUJu6r5dtJLHXkXenPgCQf4Sx2hb4e2sbCZ | 0.00 | no |

### ishares-silver-trust (iShares Silver Trust)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | ishares-silver-trust-astock | - | 0.00 | no |
| dinari-ecosystem | ishares-silver-trust-dinari-tokenized-etf | - | 0.00 | no |
| ondo-tokenized-assets | ishares-silver-trust-ondo-tokenized-stock | iy11ytbSGcUnrjE6Lfv78TFqxKyUESfku1FugS9ondo | 2033901.00 | yes |
| reality-ecosystem | ishares-silver-trust-rstock | - | 84836.00 | yes |
| robinhood-chain-stocks-ecosystem | ishares-silver-trust-robinhood-tokenized-stock | - | 421915.70 | yes |
| xstocks-ecosystem | ishares-silver-trust-xstock | XsxAd6okt8y1RRK6gNg7iJaqiWNiq5Md5EDf3ZrF2dm | 0.00 | no |

### marvell-technology (Marvell Technology)

Target: ondo-tokenized-assets · cohort of 9 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | marvell-technology-astock | - | 0.00 | no |
| backpack-securities-ecosystem | marvell-technology-backpack-securities | MRVLSjkR2ceUBukujaD3xCyHP1H3B2SzpsNTZF546jo | 33665.00 | yes |
| bstocks-ecosystem | marvell-technology-bstocks-tokenized-stock | - | 1609315.00 | yes |
| coinbase-ecosystem | marvell-technology-inc-coinbase-tokenized-stock | - | 285083.00 | yes |
| ondo-tokenized-assets | marvell-technology-ondo-tokenized-stock | FovBwhoV5KQjZCdhoM6jgXYwXLX3F8vgAfvmLH7ondo | 484559.57 | yes |
| reality-ecosystem | marvell-technology-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | marvell-technology-robinhood-tokenized-stock | - | 0.00 | no |
| stove-ecosystem | marvell-technology-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | marvell-xstock | XsuxRGDzbLjnJ72v74b7p9VY6N66uYgTCyfwwRjVCJA | 0.00 | no |

### taiwan-semiconductor-manufacturing (Taiwan Semiconductor Manufacturing - ADR)

Target: ondo-tokenized-assets · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | tsmc-bstocks-tokenized-stock | - | 884872.00 | yes |
| dinari-ecosystem | taiwan-semiconductor-manufacturing-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | taiwan-semiconductor-manufacturing-ondo-tokenized-stock | keybg184d4vyXeQdFqs4o99YsMg7xBthxTJ6Ky3ondo | 682090.00 | yes |
| reality-ecosystem | taiwan-semiconductor-rstock | - | 405065.00 | yes |
| robinhood-chain-stocks-ecosystem | taiwan-semiconductor-manufacturing-robinhood-tokenized-stock | - | 385087.65 | yes |
| st0x-ecosystem | taiwan-semiconductor-st0x-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | tsmc-xstock | XsafvsGtzFqqHgTnA3aPC83EAMkacU5mcGtcSayhpVV | 0.00 | no |

### asml-holding-nv (ASML Holding NV)

Target: ondo-tokenized-assets · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | asml-astock | - | 0.00 | no |
| bstocks-ecosystem | asml-bstocks-tokenized-stock | - | 1644686.00 | yes |
| dinari-ecosystem | asml-holding-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | asml-holding-nv-ondo-tokenized-stock | 1eLZPRsn8bAKmoxsqDMH9Q2m2k7GMNp6RLSQGm8ondo | 505128.00 | yes |
| reality-ecosystem | asml-holding-rstock | - | 11678.68 | yes |
| robinhood-chain-stocks-ecosystem | asml-holding-nv-robinhood-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | asml-xstock | XshuHQ6o6SVpUNawvnnTMxsZ4tacZsNgVCLorv7TkFq | 0.00 | no |

### trump-media-technology-group (Trump Media & Technology Group)

Target: backpack-securities-ecosystem · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | trump-media-technology-group-corp-common-stock-backpack-securities | DJTu7vi8norVzdVAffgvb39VP7wjKeTsgaMBJrzfxvoF | 1429233.00 | yes |
| bstocks-ecosystem | trump-media-technology-group-cord-bstocks-tokenized-stock | - | 625539.00 | yes |
| coinbase-ecosystem | trump-media-technology-group-corp-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | trump-media-technology-group-dinari-tokenized-stock | - | 0.00 | no |
| reality-ecosystem | trump-media-technology-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | trump-media-technology-group-corp-robinhood-token | - | 62089.00 | yes |
| xstocks-ecosystem | trump-media-technology-group-xstock | XscR1RVZydyrL6Wn7WqbW2k6EmkLuS8SqDzuyptwxoj | 0.00 | no |

### proshares-ultrapro-short-qqq (ProShares UltraPro Short QQQ)

Target: ondo-tokenized-assets · cohort of 5 issuers, 1 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | proshares-ultrapro-short-qqq-astock | - | 0.00 | no |
| bstocks-ecosystem | proshares-ultrapro-short-qqq-bstocks-tokenized-stock | - | 1775046.00 | yes |
| dinari-ecosystem | proshares-ultrapro-short-qqq-dinari-tokenized-etf | - | 0.00 | no |
| ondo-tokenized-assets | proshares-ultrapro-short-qqq-ondo-tokenized | D1tu7Fnm3cCpKyyPXrqm5GXShPqMj7a2SEjjq9fondo | 60185.00 | yes |
| reality-ecosystem | proshares-ultrapro-short-qqq-etf-rstock | - | 0.00 | no |

### amc-entertainment (AMC Entertainment)

Target: backpack-securities-ecosystem · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | amc-entertainment-backpack-securities | AMC1qwR9KhiyrQBRPrxnfo4JfMeMZqEBvt5tgTytNNoc | 323356.76 | yes |
| bstocks-ecosystem | amc-entertainment-holdings-bstocks-tokenized-stock | - | 527977.00 | yes |
| coinbase-ecosystem | amc-entertainment-holdings-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | amc-entertainment-holdings-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | amc-entertainment-ondo-tokenized-stocks | C9xNaNujcF1a5fidWAAFReFYqhLRVbyk4yPyGqzondo | 0.00 | no |
| reality-ecosystem | amc-entertainment-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | amc-entertainment-holdings-inc-robinhood-token | - | 911021.46 | yes |

### ibm (IBM)

Target: backpack-securities-ecosystem · cohort of 8 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | international-business-machines-backpack-securities | BMKdM4yUxX12moFqVk195k7coMbaybd4RUKCUdm7D1Sk | 686527.00 | yes |
| bstocks-ecosystem | ibm-bstocks-tokenized-stock | - | 422242.00 | yes |
| dinari-ecosystem | international-business-machines-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | ibm-ondo-tokenized-stock | C8bZkgSxXkyT1RgxByp2teJ24hgimPLoyEYoNa9ondo | 494420.00 | yes |
| reality-ecosystem | ibm-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | international-business-machines-corporation-robinhood-token | - | 11196.01 | yes |
| stove-ecosystem | ibm-corp-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | international-business-machines-xstock | XspwhyYPdWVM8XBHZnpS9hgyag9MKjLRyE3tVfmCbSr | 0.00 | no |

### united-states-oil-fund (United States Oil Fund)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | us-oil-fund-astock | - | 0.00 | no |
| backpack-securities-ecosystem | united-states-oil-fund-lp-backpack-securities | USNv3NkKA27Dh4nsHJDPhW4VoEcTQmjoZyJt2dqdwFu | 0.00 | no |
| dinari-ecosystem | united-states-oil-fund-dinari-tokenized-etf | - | 0.00 | no |
| ondo-tokenized-assets | united-states-oil-fund-ondo-tokenized | rpydAzWdCy85HEmoQkH5PVxYtDYQWjmLxgHHadxondo | 300235.00 | yes |
| reality-ecosystem | united-states-oil-fund-lp-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | united-states-oil-fund-robinhood-tokenized-stock | - | 1298612.80 | yes |

### coreweave (CoreWeave)

Target: ondo-tokenized-assets · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | coreweave-bstocks-tokenized-stock | - | 1153711.00 | yes |
| coinbase-ecosystem | coreweave-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | coreweave-ondo-tokenized | BfPGpgNyxe6rjAru1EJarjSBAcCABuMF5L32v7nondo | 368290.00 | yes |
| reality-ecosystem | coreweave-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | coreweave-robinhood-tokenized-stock | - | 36201.00 | yes |
| stove-ecosystem | coreweave-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | coreweave-xstock | Xs3trfdPXSZuxBJsgau6HRfu8SdrCirkwHpPNgSpJz9 | 0.00 | no |

### costco (Costco)

Target: ondo-tokenized-assets · cohort of 7 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | costco-wholesale-backpack-securities | CZEB3WNZuF2Yz1z2H81RcCk8T7fsw82KB33zqamASVsg | 23248.00 | yes |
| dinari-ecosystem | costco-wholesale-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | costco-ondo-tokenized-stock | 6btaz134wjHkR8sqhAYrtSM6tavftfxnRvnyMd8ondo | 1448455.00 | yes |
| reality-ecosystem | costco-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | costco-robinhood-tokenized-stock | - | 67069.00 | yes |
| stove-ecosystem | costco-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | costco-xstock | XsiRaD8qZm1P3KViowDYFS8rZ8BYT2g7ZEeyztthRye | 0.00 | no |

### usa-rare-earth (USA Rare Earth)

Target: ondo-tokenized-assets · cohort of 5 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | usa-rare-earth-bstocks-tokenized-stock | - | 1304720.00 | yes |
| ondo-tokenized-assets | usa-rare-earth-ondo-tokenized | aA1dRckexLmQyppFoWmjKDFjrNFUsZeGzZ7L5xpondo | 150403.00 | yes |
| reality-ecosystem | usa-rare-earth-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | usa-rare-earth-robinhood-tokenized-stock | - | 78602.00 | yes |
| xstocks-ecosystem | usa-rare-earth-inc-xstock | XsJJneENiaBPqqcdK1gMsfwi9cbw111azigzRYHoctX | 0.00 | no |

### bloom-energy (Bloom Energy)

Target: ondo-tokenized-assets · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | bloom-energy-bstocks-tokenized-stock | - | 889239.00 | yes |
| coinbase-ecosystem | bloom-energy-corporation-coinbase-tokenized-stock | - | 116078.00 | yes |
| ondo-tokenized-assets | bloom-energy-ondo-tokenized | bBMTGF7atoCizHMT3KCeqJzqR2gXFSUXr53AEDgondo | 151807.00 | yes |
| reality-ecosystem | bloom-energy-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | bloom-energy-robinhood-tokenized-stock | - | 363712.00 | yes |
| stove-ecosystem | bloom-energy-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | bloom-energy-xstock | XsmGSEqT6VXpVis3aVBDxaNwPgHNXbkjkVUCncsLkNB | 0.00 | no |

### openai-pre-ipo (OpenAI (Pre-IPO))

Target: republic-tokenized-pre-ipo-assets · cohort of 4 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| ondo-tokenized-assets | openai-ondo-private-market-note | - | 0.00 | no |
| prestocks-ecosystem | openai-prestocks-2 | PreweJYECqtQwBtpxHL171nL2K6umo692gTm7Q3rpgF | 165204.00 | yes |
| republic-tokenized-pre-ipo-assets | openai-republic-pre-ipo | 8jo8yuaQj2t48rKKUy5V7txxVihDo1Ayb2HvuBwSisS3 | 1221131.00 | yes |
| tessera-tokenized-pre-ipo-assets | openai-tessera-pre-ipo | oPAiAikWTaFj9RYoRFD35ccfwhnMcB3ThgBZRHSkjTZ | 84677.00 | yes |

### berkshire-hathaway (Berkshire Hathaway)

Target: xstocks-ecosystem · cohort of 5 issuers, 1 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | berkshire-hathaway-bstocks-tokenized-stock | - | 816043.00 | yes |
| coinbase-ecosystem | berkshire-hathaway-inc-class-b-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | berkshire-hathaway-class-b-dinari-tokenized-stock | - | 0.00 | no |
| reality-ecosystem | berkshire-hathaway-b-rstock | - | 0.00 | no |
| xstocks-ecosystem | berkshire-hathaway-xstock | Xs6B6zawENwAbWVi7w92rjazLuAr5Az59qgWKcNb45x | 645434.00 | yes |

### eli-lilly (Eli Lilly)

Target: ondo-tokenized-assets · cohort of 9 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | eli-lilly-and-company-backpack-securities | LLYuwZ33keFihgwoxXsBawy31AiRFLFSva32TYq5TvD | 36174.27 | yes |
| bstocks-ecosystem | eli-lilly-bstocks-tokenized-stock | - | 482579.00 | yes |
| coinbase-ecosystem | eli-lilly-co-coinbase-tokenized-stock | - | 119346.00 | yes |
| dinari-ecosystem | eli-lilly-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | eli-lilly-ondo-tokenized-stock | eGGxZwNSfuNKRqQLKaz2hc4QkA2mau7skyxPdj7ondo | 650812.00 | yes |
| reality-ecosystem | eli-lilly-and-co-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | eli-lilly-robinhood-tokenized-stock | - | 69867.00 | yes |
| stove-ecosystem | eli-lilly-and-co-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | eli-lilly-xstock | Xsnuv4omNoHozR6EEW5mXkw8Nrny5rB3jVfLqi6gKMH | 24743.00 | yes |

### gamestop (GameStop)

Target: ondo-tokenized-assets · cohort of 8 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | gamestop-astock | - | 0.00 | no |
| bstocks-ecosystem | gamestop-bstocks-tokenized-stock | - | 495523.00 | yes |
| coinbase-ecosystem | gamestop-corp-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | gamestop-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | gamestop-ondo-tokenized-stock | aznKt8v32CwYMEcTcB4bGTv8DXWStCpHrcCtyy7ondo | 356420.00 | yes |
| reality-ecosystem | gamestop-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | gamestop-robinhood-tokenized-stock | - | 214328.00 | yes |
| xstocks-ecosystem | gamestop-xstock | Xsf9mBktVB9BSU5kf4nHxPq5hCBJ2j2ui3ecFGxPRGc | 279861.06 | yes |

### exxon-mobil (Exxon Mobil)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| dinari-ecosystem | exxon-mobil-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | exxon-mobil-ondo-tokenized-stocks | qCYD74QnXzd9pzv6pGHQKJVwoibL6sNcPQDnpDiondo | 1265145.00 | yes |
| reality-ecosystem | exxon-mobil-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | exxon-mobil-robinhood-tokenized-stock | - | 0.00 | no |
| stove-ecosystem | exxon-mobil-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | exxon-mobil-xstock | XsaHND8sHyfMfsWPj6kSdd5VwvCayZvjYgKmmcNL5qh | 0.00 | no |

### blackberry (BlackBerry)

Target: backpack-securities-ecosystem · cohort of 4 issuers, 1 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | blackberry-backpack-securities | BBosJLw8ZzoATiEyywiifx7AgmrD2Cm3XjFWbhbRhChy | 15790.63 | yes |
| bstocks-ecosystem | blackberry-bstocks-tokenized-stock | - | 1197058.00 | yes |
| reality-ecosystem | blackberry-rstock | - | 14414.24 | yes |
| robinhood-chain-stocks-ecosystem | blackberry-limited-robinhood-token | - | 0.00 | no |

### vertiv (Vertiv)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | vertiv-astock | - | 0.00 | no |
| coinbase-ecosystem | vertiv-holdings-co-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | vertiv-ondo-tokenized | MkN2TZSYTFBdMRLf9EVcfhstTwnazH8knd9hpepondo | 1113207.00 | yes |
| reality-ecosystem | vertiv-holdings-rstock | - | 58904.00 | yes |
| robinhood-chain-stocks-ecosystem | vertiv-holdings-co-robinhood-token | - | 0.00 | no |
| xstocks-ecosystem | vertiv-holdings-co-xstock | XsLUiVEwYeoneKpgR1C2Q4DBUZhX4xDktSCfQqq8zmn | 0.00 | no |

### coherent (Coherent)

Target: ondo-tokenized-assets · cohort of 6 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | coherent-backpack-securities | CoHRpXjDRHiZ1EJKi6z5ugwpF8tcoCdWfdtMYgXGcR5X | 0.00 | no |
| bstocks-ecosystem | coherent-bstocks-tokenized-stock | - | 766289.00 | yes |
| ondo-tokenized-assets | coherent-ondo-tokenized | BXMkru8ded26p71gJ3AMMwJmwZaYYfQjRo8vbZzondo | 374034.00 | yes |
| reality-ecosystem | coherent-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | coherent-corp-robinhood-token | - | 0.00 | no |
| xstocks-ecosystem | coherent-xstock | XsipFyePxrgwZJrX4s26RJ25cqwpkfn6ec8JLy26w5b | 0.00 | no |

### western-digital (Western Digital)

Target: ondo-tokenized-assets · cohort of 8 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | western-digital-astock | - | 0.00 | no |
| backpack-securities-ecosystem | western-digital-backpack-securities | WDCAeonhdKy1STyAxvcFfmWsZknQTGnMPCz2Cw8tJzh | 0.00 | no |
| bstocks-ecosystem | western-digital-bstocks-tokenized-stock | - | 769986.00 | yes |
| coinbase-ecosystem | western-digital-corporation-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | western-digital-ondo-tokenized | FLqH2jB2DZPJP5nnVFAakRKaNTcDZtq71Pnpp6Aondo | 149841.00 | yes |
| reality-ecosystem | western-digital-rstock | - | 189589.00 | yes |
| robinhood-chain-stocks-ecosystem | western-digital-corporation-robinhood-token | - | 0.00 | no |
| xstocks-ecosystem | western-digital-xstock | XsmopJuh6C6uNFJa3KaVoYqEtrf3Y7M5LYwRLKLER3h | 0.00 | no |

### shopify (Shopify)

Target: ondo-tokenized-assets · cohort of 5 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | shopify-backpack-securities | SH55hfaipFAbwT42nQYhRoM5o5t61QpkmJ6p62vXB3m | 17494.34 | yes |
| dinari-ecosystem | shopify-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | shopify-ondo-tokenized-stock | ivdDracs2s7jCP698dJXKSEQdVrNj9hasJL1Uq1ondo | 1079780.00 | yes |
| reality-ecosystem | shopify-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | shopify-robinhood-tokenized-stock | - | 0.00 | no |

### mara-holdings (MARA Holdings)

Target: ondo-tokenized-assets · cohort of 5 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | mara-holdings-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | mara-holdings-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | mara-holdings-ondo-tokenized-stock | ETCJUmuhs5aY62xgEVWCZ5JR8KPdeXUaJz3LuC5ondo | 1030763.00 | yes |
| reality-ecosystem | mara-holdings-rstock | - | 0.00 | no |
| xstocks-ecosystem | mara-xstock | XsguBZPkM9BDmxspmWe29EmrYZBv21ENcC27Pqh7grB | 0.00 | no |

### pdd-holdings (PDD Holdings)

Target: ondo-tokenized-assets · cohort of 5 issuers, 1 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | pdd-holdings-bstocks-tokenized-stock | - | 560575.00 | yes |
| coinbase-ecosystem | pdd-holdings-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | pdd-holdings-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | pdd-holdings-ondo-tokenized | PnjETBCLC318DRejo9cMQKAmET9PvW8AEFGWMNtondo | 278762.00 | yes |
| reality-ecosystem | pdd-holdings-rstock | - | 167860.00 | yes |

### strategy-pp-variable (Strategy PP Variable)

Target: ondo-tokenized-assets · cohort of 5 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | strategy-stretch-preferred-stock-backpack-securities | STRCfnmWSabEJzhJdT1zNYv1Aub82Zf1JqeyzCHCsPT | 0.00 | no |
| dinari-ecosystem | strategy-stretch-preferred-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | strategy-stretch-preferred-ondo-tokenized | y6kSRF4i9tfMMjZziPHtQE1PeUS6bWEHTzZMFgXondo | 695753.00 | yes |
| reality-ecosystem | strategy-inc-var-rt-ser-a-perp-stretch-preferred-stk-rstock | - | 0.00 | no |
| xstocks-ecosystem | strategy-pp-variable-xstock | Xs78JED6PFZxWc2wCEPspZW9kL3Se5J7L5TChKgsidH | 284414.00 | yes |

### reddit (Reddit)

Target: ondo-tokenized-assets · cohort of 9 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | reddit-astock | - | 0.00 | no |
| backpack-securities-ecosystem | reddit-backpack-securities | RDDTGbhHwVXfyCvQMXzzowKjf5qrYBZAnehoXW83ooh | 95729.00 | yes |
| bstocks-ecosystem | reddit-bstocks-tokenized-stock | - | 486009.00 | yes |
| coinbase-ecosystem | reddit-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | reddit-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | reddit-ondo-tokenized-stock | HXFrTf9v9NdjGUTnx4sojR3Cf92hoBsQFUxKTN7ondo | 216159.00 | yes |
| reality-ecosystem | reddit-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | reddit-robinhood-tokenized-stock | - | 131636.00 | yes |
| xstocks-ecosystem | reddit-xstock | XsXEEJX7WoXfre8ZqYx1M1yXnEwd1Ww3YhvfESA2DzE | 0.00 | no |

### qualcomm (Qualcomm)

Target: ondo-tokenized-assets · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | qualcomm-bstocks-tokenized-stock | - | 541095.00 | yes |
| coinbase-ecosystem | qualcomm-incorporated-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | qualcomm-ondo-tokenized-stock | hrmX7MV5hifoaBVjnrdpz698yABxrbBNAcWtWo9ondo | 319564.00 | yes |
| reality-ecosystem | qualcomm-rstock | - | 55754.00 | yes |
| robinhood-chain-stocks-ecosystem | qualcomm-robinhood-tokenized-stock | - | 0.00 | no |
| stove-ecosystem | qualcomm-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | qualcomm-xstock | XsUUG8bjFN2KvzLTpzavvEKdAjMAeLTZiTeAQJ9uhvB | 0.00 | no |

### astera-labs (Astera Labs)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | astera-labs-bstocks-tokenized-stock | - | 690727.00 | yes |
| coinbase-ecosystem | astera-labs-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | astera-labs-ondo-tokenized | cskxd6aqyqJMYgLZmFYfYecWkjasRJDEtm1QVxsondo | 157171.00 | yes |
| reality-ecosystem | astera-labs-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | astera-labs-inc-robinhood-token | - | 0.00 | no |
| xstocks-ecosystem | astera-labs-xstock | XsuJLDjTibUFnh1gNgnXeDSjQTVffnaWFKzUht5rVvc | 0.00 | no |

### dell (Dell)

Target: ondo-tokenized-assets · cohort of 9 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | dell-technologies-astock | - | 0.00 | no |
| backpack-securities-ecosystem | dell-technologies-backpack-securities | DELL2aRKQz7DMq5DrKLtkn47ZCnbxXPZXrSGbkmd13wy | 34927.69 | yes |
| bstocks-ecosystem | dell-bstocks-tokenized-stock | - | 525171.00 | yes |
| coinbase-ecosystem | dell-technologies-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | dell-technologies-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | dell-technologies-ondo-tokenized | cFDP5SsUBeKrV1RkKHdaofHBSfRW8cBd7DiaPTSLAon | 173015.00 | yes |
| reality-ecosystem | dell-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | dell-robinhood-tokenized-stock | - | 92936.00 | yes |
| xstocks-ecosystem | dell-technologies-inc-xstock | Xsu7Tc5J2fVUE4H5vYAiSr34cvLJeCsYPMjAYnayQn6 | 0.00 | no |

### ishares-semiconductor-etf (iShares Semiconductor ETF)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | ishares-semiconductor-etf-bstocks-tokenized-etf | - | 269675.00 | yes |
| dinari-ecosystem | ishares-semiconductor-etf-dinari-tokenized-etf | - | 0.00 | no |
| ondo-tokenized-assets | ishares-semiconductor-etf-ondo-tokenized | EN5pHc1LccUSojxb7kkyQi7v7iJN5RpDq6qz3DHondo | 34071.00 | yes |
| reality-ecosystem | ishares-semiconductor-etf-rstock | - | 490598.00 | yes |
| robinhood-chain-stocks-ecosystem | ishares-semiconductor-etf-robinhood-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | ishares-semiconductor-xstock | XsEsHeiNZf88sABxu74TPuXbQThdaQGdzPVZUBicjtQ | 0.00 | no |

### corning (Corning)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | corning-bstocks-tokenized-stock | - | 647870.00 | yes |
| ondo-tokenized-assets | corning-ondo-tokenized | YQzNQh2YSFQ6nh91E8Ja71U6JuZDLap5jJCsELGondo | 143057.00 | yes |
| reality-ecosystem | corning-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | corning-robinhood-tokenized-stock | - | 0.00 | no |
| stove-ecosystem | corning-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | corning-xstock | Xsg3UgvjxpUgV3WZx9Wt9deLx7qvKYp6ZLY6xMY2Dfq | 0.00 | no |

### nokia (Nokia)

Target: ondo-tokenized-assets · cohort of 4 issuers, 1 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | nokia-bstocks-tokenized-stock | - | 631915.00 | yes |
| coinbase-ecosystem | nokia-corporation-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | nokia-ondo-tokenized | amE2ANm5dyG6RTkJHdtzvWcuR8ChBZCEm5Jiqwdondo | 147653.00 | yes |
| reality-ecosystem | nokia-rstock | - | 0.00 | no |

### jpmorgan-chase (JPMorgan Chase)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | jpmorgan-chase-bstocks-tokenized-stock | - | 391637.12 | yes |
| dinari-ecosystem | jpmorgan-chase-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | jpmorgan-chase-ondo-tokenized-stock | E5Gczsavxcomqf6Cw1sGCKLabL1xYD2FzKxVoB4ondo | 277241.00 | yes |
| reality-ecosystem | jpmorgan-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | jpmorgan-chase-co-robinhood-token | - | 0.00 | no |
| xstocks-ecosystem | jpmorgan-chase-xstock | XsMAqkcKsUewDrzVkait4e5u4y8REgtyS7jWgCpLV2C | 0.00 | no |

### credo-technology-group-holding (Credo Technology Group Holding)

Target: ondo-tokenized-assets · cohort of 4 issuers, 1 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | credo-technology-bstocks-tokenized-stock | - | 514509.00 | yes |
| ondo-tokenized-assets | credo-technology-group-holding-ondo-tokenized | d4Rc6KvP3nQT8zC86Z31zM1DJCSfUD6y424cKnZondo | 152804.00 | yes |
| reality-ecosystem | credo-technology-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | credo-technology-group-holding-ltd-ordinary-shares-robinhood-token | - | 0.00 | no |

### ast-spacemobile (AST SpaceMobile)

Target: ondo-tokenized-assets · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | ast-spacemobile-bstocks-tokenized-stock | - | 504075.00 | yes |
| coinbase-ecosystem | ast-spacemobile-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | ast-spacemobile-ondo-tokenized | B6ry9goGNvVbhq7gWHzs3p6emJ1gLaMhu4By9TTondo | 151648.00 | yes |
| reality-ecosystem | ast-spacemobile-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | ast-spacemobile-robinhood-tokenized-stock | - | 0.00 | no |
| stove-ecosystem | ast-spacemobile-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | ast-spacemobile-xstock | XsR4LAtaBgTKTRUhiijY1ba13nx4bepeEcag2Pr4dZ1 | 0.00 | no |

### paypal (PayPal)

Target: ondo-tokenized-assets · cohort of 8 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | paypal-bstocks-tokenized-stock | - | 477815.00 | yes |
| coinbase-ecosystem | paypal-holdings-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | paypal-holdings-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | paypal-ondo-tokenized-stock | hM7B3UQTTR81mS27SxDDPzBbjejmo8fnpFjzgv9ondo | 146228.00 | yes |
| reality-ecosystem | paypal-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | paypal-holdings-inc-robinhood-token | - | 0.00 | no |
| stove-ecosystem | paypal-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | paypal-xstock | XshWQWYVp5ff8CrAEsGmLVKD47nBWi3Ygn5v8wXK27G | 0.00 | no |

### seagate (Seagate)

Target: ondo-tokenized-assets · cohort of 5 issuers, 1 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | seagate-technology-astock | - | 0.00 | no |
| bstocks-ecosystem | seagate-bstocks-tokenized-stock | - | 413626.00 | yes |
| ondo-tokenized-assets | seagate-ondo-tokenized | EXtprP1wzrNo2bByrU9JyzqEg2hQMSCVJakeHHYondo | 141016.00 | yes |
| reality-ecosystem | seagate-technology-rstock | - | 0.00 | no |
| stove-ecosystem | seagate-technology-stove-tokenized-stock | - | 0.00 | no |

### adobe (Adobe)

Target: ondo-tokenized-assets · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | adobe-bstocks-tokenized-stock | - | 156703.00 | yes |
| coinbase-ecosystem | adobe-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | adobe-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | adobe-ondo-tokenized-stock | 12Rh6JhfW4X5fKP16bbUdb4pcVCKDHFB48x8GG33ondo | 380274.00 | yes |
| reality-ecosystem | adobe-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | adobe-inc-robinhood-token | - | 0.00 | no |
| xstocks-ecosystem | adobe-xstock | XsDZMGEU8zadWFCkTtPBoPWYcUX3JHVmghnwf2Mve2q | 0.00 | no |

### arm-holdings-plc (Arm Holdings plc)

Target: ondo-tokenized-assets · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | arm-holdings-astock | - | 0.00 | no |
| bstocks-ecosystem | arm-bstocks-tokenized-stock | - | 236209.00 | yes |
| coinbase-ecosystem | arm-holdings-plc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | arm-holdings-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | arm-holdings-plc-ondo-tokenized-stock | 15SsCZqCsM9fZGhTmP4rdJTPT9WGZKazDSsgeQ8ondo | 273964.00 | yes |
| reality-ecosystem | arm-holdings-rstock | - | 0.00 | no |
| xstocks-ecosystem | arm-xstock | XswUFSYE5CWsZM3X3yo6e2pZvxcAzx912DonGvgUFka | 0.00 | no |

### ishares-gold-trust (iShares Gold Trust)

Target: ondo-tokenized-assets · cohort of 4 issuers, 1 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| dinari-ecosystem | ishares-gold-trust-dinari-tokenized-etf | - | 0.00 | no |
| ondo-tokenized-assets | ishares-gold-trust-ondo-tokenized-stock | M77ZvkZ8zW5udRbuJCbuwSwavRa7bGAZYMTwru8ondo | 481359.00 | yes |
| reality-ecosystem | ishares-gold-trust-rstock | - | 0.00 | no |
| st0x-ecosystem | ishares-gold-trust-st0x-tokenized-etf | - | 0.00 | no |

### oklo (Oklo)

Target: ondo-tokenized-assets · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | oklo-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | oklo-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | oklo-ondo-tokenized | m6oDLvJT7rY7M1TxuLWP3pWmAPg2cCWDQR1NKiEondo | 438868.00 | yes |
| reality-ecosystem | oklo-inc-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | oklo-inc-robinhood-token | - | 0.00 | no |
| stove-ecosystem | oklo-inc-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | oklo-xstock | XsJb1p4Ks6VFggq68JyMz7S3kdRfkqh4wA6EMyxi4DD | 0.00 | no |

### applied-materials (Applied Materials)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| bstocks-ecosystem | applied-materials-bstocks-tokenized-stock | - | 143984.00 | yes |
| ondo-tokenized-assets | applied-materials-ondo-tokenized-stocks | 7eRX747PSbVtGVx3qD5UFdkNM2BfTy86ikUiCMhondo | 292540.00 | yes |
| reality-ecosystem | applied-materials-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | applied-materials-robinhood-tokenized-stock | - | 0.00 | no |
| stove-ecosystem | applied-materials-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | applied-materials-inc-xstock | XsQZdaWUAGC4R3fgD2N1fupKvJfJq6YM51ccnsLUWFA | 0.00 | no |

### super-micro-computer (Super Micro Computer)

Target: ondo-tokenized-assets · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | super-micro-computer-astock | - | 0.00 | no |
| bstocks-ecosystem | super-micro-computer-bstocks-tokenized-stock | - | 159815.00 | yes |
| ondo-tokenized-assets | super-micro-computer-ondo-tokenized-stock | jLca79XzcewRuBZyaJxVxuKpUHcEix1X4CP1RP9ondo | 274725.00 | yes |
| reality-ecosystem | super-micro-computer-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | super-micro-computer-robinhood-tokenized-stock | - | 0.00 | no |
| stove-ecosystem | super-micro-computer-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | super-micro-computer-inc-xstock | XsMxAoJP47FQGLsVUvSS2QfBaHdNsd7DRU6nWRL8RSa | 0.00 | no |

### ge-vernova (GE Vernova)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | ge-vernova-astock | - | 0.00 | no |
| bstocks-ecosystem | ge-vernova-bstocks-tokenized-stock | - | 281743.00 | yes |
| ondo-tokenized-assets | ge-vernova-ondo-tokenized | CgZSv89BL58ybWfWobANKEU8nV9jYfFw23G2DZEondo | 149442.00 | yes |
| reality-ecosystem | ge-vernova-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | ge-vernova-inc-robinhood-token | - | 0.00 | no |
| xstocks-ecosystem | ge-vernova-inc-xstock | XswXzAsMV9kebQjCVtr1btvrQgQ7C4C9kKgH4QYAVzw | 0.00 | no |

### salesforce (Salesforce)

Target: ondo-tokenized-assets · cohort of 9 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | salesforce-astock | - | 0.00 | no |
| bstocks-ecosystem | salesforce-bstocks-tokenized-stock | - | 99992.00 | yes |
| coinbase-ecosystem | salesforce-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | salesforce-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | salesforce-ondo-tokenized-stock | 7D7ukbcnUNYt7Et5vtsDZhAy28MKu9pkHka1Hp9ondo | 289928.00 | yes |
| reality-ecosystem | salesforce-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | salesforce-inc-robinhood-token | - | 0.00 | no |
| stove-ecosystem | salesforce-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | salesforce-xstock | XsczbcQ3zfcgAEt9qHQES8pxKAVG5rujPSHQEXi4kaN | 0.00 | no |

### ondas-holdings (Ondas Holdings)

Target: ondo-tokenized-assets · cohort of 4 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | ondas-inc-astock | - | 0.00 | no |
| ondo-tokenized-assets | ondas-holdings-ondo-tokenized | 7qy1j4Mechfyr6uAST3djH4vk4kiEYC2cjEytXdondo | 374607.00 | yes |
| reality-ecosystem | ondas-rstock | - | 0.00 | no |
| xstocks-ecosystem | ondas-xstock | Xsgc9YTqdAH1GzDLBGQcScCMgkKsVBn4hBmqtNRospY | 0.00 | no |

### uber (Uber)

Target: ondo-tokenized-assets · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | uber-technologies-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | uber-technologies-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | uber-ondo-tokenized-stock | KJNeFW3kk3ycPjXpC6cbuyckjeYHacc2ekhtAi5ondo | 372996.00 | yes |
| reality-ecosystem | uber-technologies-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | uber-technologies-inc-robinhood-token | - | 0.00 | no |
| stove-ecosystem | uber-technologies-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | uber-xstock | XsAsZLF4MmsvS1sDxRMrUz7REjHfwbC9UAMXSRBqgEB | 0.00 | no |

### roblox (Roblox)

Target: backpack-securities-ecosystem · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | roblox-backpack-securities | RBLXDGRD64AtRamHMFVcjqne3Ar7NLWtFtYNtsrf1cE | 320976.00 | yes |
| coinbase-ecosystem | roblox-corporation-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | roblox-dinari-tokenized-stock | - | 0.00 | no |
| reality-ecosystem | roblox-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | roblox-robinhood-tokenized-stock | - | 51672.98 | yes |
| xstocks-ecosystem | roblox-xstock | Xss5RAku5EH6UViFdvW7ss9xQjwQLsrs2opPMhb3k43 | 0.00 | no |

### d-wave-quantum (D-Wave Quantum)

Target: ondo-tokenized-assets · cohort of 7 issuers, 1 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | d-wave-quantum-astock | - | 0.00 | no |
| coinbase-ecosystem | d-wave-quantum-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | d-wave-quantum-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | d-wave-quantum-ondo-tokenized-stock | hqJXutLF6f7DxStrWCrnZDfXzbNTZmvi3KheVi6ondo | 369474.00 | yes |
| reality-ecosystem | d-wave-quantum-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | d-wave-quantum-robinhood-tokenized-stock | - | 0.00 | no |
| stove-ecosystem | d-wave-quantum-stove-tokenized-stock | - | 0.00 | no |

### robostrategy (RoboStrategy)

Target: backpack-securities-ecosystem · cohort of 6 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | robostrategy-inc-astock | - | 0.00 | no |
| backpack-securities-ecosystem | robostrategy-backpack-securities | BoTx8y9ynfdxf5ZjWtCoBVkff52qKA82ysaLU8ZM6d8T | 243587.00 | yes |
| bstocks-ecosystem | robostrategy-bstocks-tokenized-stock | - | 124898.00 | yes |
| ondo-tokenized-assets | robostrategy-ondo-tokenized | b8UDyp3Yx19rcdaBUNegoojyUdhPpiPQ46bFrtQQQon | 0.00 | no |
| reality-ecosystem | robostrategy-rstock | - | 0.00 | no |
| xstocks-ecosystem | robostrategy-xstock | Xsi8P9r7ZWDBBnBj9JTfnKWqyKNV19X2CQPWQsGdjnS | 0.00 | no |

### mp-materials (MP Materials)

Target: ondo-tokenized-assets · cohort of 5 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | mp-materials-corp-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | mp-materials-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | mp-materials-ondo-tokenized | XwFm5GiKPVTvPiEbQpdc6vJbFEpsUXRMf6TcSxnondo | 358554.00 | yes |
| reality-ecosystem | mp-materials-rstock | - | 0.00 | no |
| xstocks-ecosystem | mp-materials-xstock | XsFARXCfXKCdu6BxV2WACBt3Dk88nxLujoqPzyyBib9 | 0.00 | no |

### chevron (Chevron)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | chevron-corporation-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | chevron-corp-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | chevron-ondo-tokenized-stock | 7tgKziACteG26VjV5xKufojKxwTgCFyTwmWUmz5ondo | 353579.00 | yes |
| reality-ecosystem | chevron-rstock | - | 0.00 | no |
| stove-ecosystem | chevron-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | chevron-xstock | XsNNMt7WTNA2sV3jrb1NNfNgapxRF5i4i6GcnTRRHts | 0.00 | no |

### snowflake (Snowflake)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | snowflake-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | snowflake-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | snowflake-ondo-tokenized-stock | JmFLCBwoNvcXy6B2VqABg6m784ubkXpaEx3p7S5ondo | 303216.00 | yes |
| reality-ecosystem | snowflake-rstock | - | 48338.00 | yes |
| robinhood-chain-stocks-ecosystem | snowflake-inc-robinhood-token | - | 0.00 | no |
| xstocks-ecosystem | snowflake-xstock | Xs3QCTNpPWTFYRQ9yPv9gsvWKNJGk45UQ1bb1w7xznc | 0.00 | no |

### cisco-systems (Cisco Systems)

Target: ondo-tokenized-assets · cohort of 8 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | cisco-astock | - | 0.00 | no |
| coinbase-ecosystem | cisco-systems-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | cisco-systems-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | cisco-systems-ondo-tokenized-stock | 7DWcZE1uVc8m2mf9pV8KNov28ET7HsvHkhrhgr9ondo | 323914.00 | yes |
| reality-ecosystem | cisco-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | cisco-systems-inc-robinhood-token | - | 0.00 | no |
| stove-ecosystem | cisco-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | cisco-xstock | Xsr3pdLQyXvDJBFgpR5nexCEZwXvigb8wbPYp4YoNFf | 0.00 | no |

### walmart (Walmart)

Target: ondo-tokenized-assets · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | walmart-astock | - | 0.00 | no |
| coinbase-ecosystem | walmart-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | walmart-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | walmart-ondo-tokenized-stock | LZddqAqKqJW9oMZSjTxCUmbmzBRQtv9gMkD9hZ3ondo | 323641.00 | yes |
| reality-ecosystem | walmart-rstock | - | 0.00 | no |
| stove-ecosystem | walmart-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | walmart-xstock | Xs151QeqTCiuKtinzfRATnUESM2xTU6V9Wy8Vy538ci | 0.00 | no |

### global-x-copper-miners-etf (Global X Copper Miners ETF)

Target: ondo-tokenized-assets · cohort of 4 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | global-x-copper-miners-etf-backpack-securities | CzLTZppPdZtTjyq3WGpHLstoc3GLhu7zH5Zg6xUa6Gv5 | 0.00 | no |
| ondo-tokenized-assets | global-x-copper-miners-etf-ondo-tokenized-etf | X7j77hTmjZJbepkXXBcsEapM8qNgdfihkFj6CZ5ondo | 313815.00 | yes |
| reality-ecosystem | global-x-copper-miners-etf-rstock | - | 0.00 | no |
| xstocks-ecosystem | global-x-copper-miners-xstock | XsybfiKkD4UmjkAGT2uR8X2sq9AWFtvGJM2KTffoALZ | 0.00 | no |

### mastercard (Mastercard)

Target: ondo-tokenized-assets · cohort of 6 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | mastercard-backpack-securities | MAmmpuFSY2QkdyFFe8YJmZ1rtJTYVx4B3cNCFxsPo2w | 0.00 | no |
| dinari-ecosystem | mastercard-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | mastercard-ondo-tokenized-stock | EsVHcyRxXFJCLMiuYLWhoDygrNe1BJGpYeZ17X7ondo | 290791.00 | yes |
| reality-ecosystem | mastercard-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | mastercard-incorporated-robinhood-token | - | 0.00 | no |
| xstocks-ecosystem | mastercard-xstock | XsApJFV9MAktqnAc6jqzsHVujxkGm9xcSUffaBoYLKC | 20847.00 | yes |

### unitedhealth (UnitedHealth)

Target: ondo-tokenized-assets · cohort of 5 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | unitedhealth-group-incorporated-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | unitedhealth-ondo-tokenized-stock | kPBGL8vAwKN3UGmr9cjkM2dU79SC3nzTC9yu7F8ondo | 290208.00 | yes |
| reality-ecosystem | unitedhealth-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | unitedhealth-group-incorporated-robinhood-token | - | 0.00 | no |
| xstocks-ecosystem | unitedhealth-xstock | XszvaiXGPwvk2nwb3o9C1CX4K6zH8sez11E6uyup6fe | 16412.52 | yes |

### arista-networks (Arista Networks)

Target: ondo-tokenized-assets · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | arista-networks-astock | - | 0.00 | no |
| coinbase-ecosystem | arista-networks-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | arista-networks-ondo-tokenized-stocks | Cq6QtvHpXbJWtFaiMhUDtHy8YVZ95gcD1oZ1cohondo | 293318.00 | yes |
| reality-ecosystem | arista-networks-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | arista-networks-robinhood-token | - | 0.00 | no |
| stove-ecosystem | arista-networks-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | arista-networks-inc-xstock | XsrsM2RgtYxXqxmy4iWgxQJUkkHG1U5wzi74sVNUW8m | 0.00 | no |

### novo-nordisk (Novo Nordisk)

Target: ondo-tokenized-assets · cohort of 5 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | novo-nordisk-a-s-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | novo-nordisk-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | novo-nordisk-ondo-tokenized-stock | GeV7S8vjP8qdYZpdGv2Xi6e7MUMCk8NAAp2z7g5ondo | 289341.00 | yes |
| reality-ecosystem | novo-nordisk-a-s-rstock | - | 0.00 | no |
| xstocks-ecosystem | novo-nordisk-xstock | XsfAzPzYrYjd4Dpa9BU3cusBsvWfVB9gBcyGC87S57n | 0.00 | no |

### rivian-automotive (Rivian Automotive)

Target: ondo-tokenized-assets · cohort of 7 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | rivian-automotive-backpack-securities | RcZmt84VMJv9bDhKqmw1uWDahYrUT468VwAChTnfD8p | 0.00 | no |
| coinbase-ecosystem | rivian-automotive-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | rivian-automotive-ondo-tokenized | AXRsYFt7TXNQ3DcY6BkvRgPV6VsYMURyDtaeudjondo | 284052.00 | yes |
| reality-ecosystem | rivian-automotive-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | rivian-automotive-robinhood-tokenized-stock | - | 0.00 | no |
| stove-ecosystem | rivian-automotive-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | rivian-automotive-xstock | XsoxDMY8s3ZV7zD4Yd87wAvURyxA8VXkd7w6HNuQkzj | 0.00 | no |

### boeing (Boeing)

Target: ondo-tokenized-assets · cohort of 7 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | the-boeing-company-backpack-securities | BArimz1PcKZr8PcPh3tcZ2dg4S7FJLk3cw6R5F8GsHKg | 0.00 | no |
| coinbase-ecosystem | the-boeing-company-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | boeing-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | boeing-ondo-tokenized-stock | 1YVZ4LGpq8CAhpdpm3mgy7GgPb83gJczCpxLUQ3ondo | 269935.00 | yes |
| reality-ecosystem | boeing-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | boeing-robinhood-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | boeing-xstock | XsBcnKnZMsPaerLiUQ4eMFy4Fjysot4RugYXYDjiqCP | 0.00 | no |

### lam-research (Lam Research)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | lam-research-corporation-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | lam-research-ondo-tokenized | wFJoeEYpKg9oRhyJy6BWTT3J95gmXBLvoeikDQNondo | 266972.00 | yes |
| reality-ecosystem | lam-research-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | lam-research-corporation-robinhood-token | - | 0.00 | no |
| stove-ecosystem | lam-research-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | lam-research-corporation-xstock | XsSN912SN4Whn2xn59vWZHt1uLbw9WnoNGp5MigmHFf | 0.00 | no |

### ionq (IonQ)

Target: ondo-tokenized-assets · cohort of 8 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | ionq-astock | - | 0.00 | no |
| coinbase-ecosystem | ionq-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | ionq-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | ionq-ondo-tokenized | DDZQijTbaSd3Kas1r1bgCnHPayk8vTP8SfZWp5Tondo | 157079.55 | yes |
| reality-ecosystem | ionq-rstock | - | 103327.00 | yes |
| robinhood-chain-stocks-ecosystem | ionq-robinhood-tokenized-stock | - | 0.00 | no |
| stove-ecosystem | ionq-inc-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | ionq-xstock | XsqFgFeprZEpayi92MTQGheZiNFmTi2TRJRmrHjCzMx | 0.00 | no |

### vistra (Vistra)

Target: ondo-tokenized-assets · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | vistra-astock | - | 0.00 | no |
| bstocks-ecosystem | vistra-corp-bstocks-tokenized-stock | - | 80269.00 | yes |
| coinbase-ecosystem | vistra-corp-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | vistra-ondo-tokenized | h6MW8GFpfzxFa1JNn6hZNnBF3t4fj9SHAXKy6LXondo | 145907.00 | yes |
| reality-ecosystem | vistra-energy-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | vistra-corp-robinhood-token | - | 0.00 | no |
| xstocks-ecosystem | vistra-xstock | Xs936JPaWKEXmpu54DZ149GETV7PmsnTqnMWxgcPNAj | 0.00 | no |

### coca-cola (Coca-Cola)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | the-coca-cola-company-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | coca-cola-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | coca-cola-ondo-tokenized-stock | e6G4pfFcrdKxJuZ4YXixRFfMbpMvgXG2Mjcus71ondo | 137244.00 | yes |
| reality-ecosystem | coca-cola-rstock | - | 14901.24 | yes |
| stove-ecosystem | coca-cola-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | coca-cola-xstock | XsaBXg8dU5cPM6ehmVctMkVqoiRG2ZjMo1cyBJ3AykQ | 65777.24 | yes |

### cloudflare (Cloudflare)

Target: ondo-tokenized-assets · cohort of 4 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| ondo-tokenized-assets | cloudflare-ondo-tokenized | ZtAY65FCh3YB9H1wkbjRxxY5nXt9VfuTTz3Mzbuondo | 155992.00 | yes |
| reality-ecosystem | cloudflare-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | cloudflare-inc-robinhood-token | - | 44744.74 | yes |
| xstocks-ecosystem | cloudflare-xstock | XsR3LAMkzuPP8DnfYaiB2grTWqkBVy286gjJVErK1bi | 0.00 | no |

### quantum-computing (Quantum Computing)

Target: backpack-securities-ecosystem · cohort of 7 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | quantum-computing-inc-astock | - | 0.00 | no |
| backpack-securities-ecosystem | quantum-computing-backpack-securities | QUBTAD8C9bMU9LvmMNgKPhrmBGbHvxpu6vfWQtThxxw | 186107.00 | yes |
| coinbase-ecosystem | quantum-computing-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | quantum-computing-ondo-tokenized | E4YowrHx5wm4RtSjfuvTqtNH3Wf7NEj5tYZGD9Bondo | 0.00 | no |
| reality-ecosystem | quantum-computing-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | quantum-computing-robinhood-tokenized-stock | - | 11437.92 | yes |
| xstocks-ecosystem | quantum-computing-xstock | XsRJiWgqGJrDaidERfWfdZkaxdA4VPjVEqN6XFctpp3 | 0.00 | no |

### nike (Nike)

Target: ondo-tokenized-assets · cohort of 7 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | nike-backpack-securities | NKEda5nHhNGgjrE9nDdMvaEmkmJ96qqxzBVZEcKmjSg | 27623.00 | yes |
| dinari-ecosystem | nike-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | nike-ondo-tokenized-stock | g646pcdG2Rt5DH9WZzL7VVnVDWCCMTTrnktwE74ondo | 150253.00 | yes |
| reality-ecosystem | nike-rstock | - | 0.00 | no |
| st0x-ecosystem | nike-st0x-tokenized-stock | - | 0.00 | no |
| stove-ecosystem | nike-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | nike-xstock | XsGYpMvKbVt6ViHqRd7cF3s746dAMFBQWcC49hB9VVP | 0.00 | no |

### intuitive-machines (Intuitive Machines)

Target: ondo-tokenized-assets · cohort of 4 issuers, 1 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | intuitive-machines-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | intuitive-machines-ondo-tokenized | DiDWPZ7vQXfpaeQ8BX68XuDYeiQLv7diDxdeUpaondo | 145861.00 | yes |
| reality-ecosystem | intuitive-machines-rstock | - | 12838.31 | yes |
| robinhood-chain-stocks-ecosystem | intuitive-machines-robinhood-tokenized-stock | - | 0.00 | no |

### disney (Disney)

Target: ondo-tokenized-assets · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | the-walt-disney-company-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | walt-disney-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | disney-ondo-tokenized-stock | mJf1xT3suXtkXBCfZcE9oUUuyxkvSgqYBWiX7v1ondo | 157317.00 | yes |
| reality-ecosystem | disney-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | the-walt-disney-company-robinhood-token | - | 0.00 | no |
| stove-ecosystem | disney-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | the-walt-disney-xstock | Xsg93jDV656ULQ5u9yT2x5DS9b4xGD8aDCtfESSW6Bb | 0.00 | no |

### freeport-mcmoran (Freeport-McMoRan)

Target: ondo-tokenized-assets · cohort of 4 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| ondo-tokenized-assets | freeport-mcmoran-ondo-tokenized | CY8ttw5rYCT6fFBJwqXofefqa7Ji9E8zfLmhRLmondo | 157207.00 | yes |
| reality-ecosystem | freeport-mcmoran-rstock | - | 0.00 | no |
| stove-ecosystem | freeport-mcmoran-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | freeport-mcmoran-xstock | XsT9Z9BYM5Bp2JAuKVgw1XLdENGyvQwC5C2gAuzeKyY | 0.00 | no |

### blackrock-inc (Blackrock)

Target: ondo-tokenized-assets · cohort of 4 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| dinari-ecosystem | blackrock-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | blackrock-inc-ondo-tokenized-stock | 5H1VpMzRuoNtRbPTRCz35ETtEUtnkt8hJuQb9v7ondo | 156211.00 | yes |
| reality-ecosystem | blackrock-rstock | - | 0.00 | no |
| xstocks-ecosystem | blackrock-xstock | Xs5ywCCaayf3TFdxFxuJCr25XMoqY6vdfJKkSHE4D6r | 0.00 | no |

### bank-of-america (Bank of America)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | bank-of-america-corporation-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | bank-of-america-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | bank-of-america-ondo-tokenized-stocks | Wk8gC6iTNp8dqd4ghkJ3h1giiUnyhykwHh7tYWjondo | 154559.00 | yes |
| reality-ecosystem | bank-of-america-rstock | - | 0.00 | no |
| stove-ecosystem | bank-of-america-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | bank-of-america-xstock | XswsQk4duEQmCbGzfqUUWYmi7pV7xpJ9eEmLHXCaEQP | 0.00 | no |

### equinix (Equinix)

Target: ondo-tokenized-assets · cohort of 4 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| dinari-ecosystem | equinix-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | equinix-ondo-tokenized-stock | aheEdmuryJU8ymy8LjYheZH5i2BW1UMsfuWQKD2ondo | 154314.00 | yes |
| reality-ecosystem | equinix-rstock | - | 0.00 | no |
| xstocks-ecosystem | equinix-xstock | XsBo6pg8N9kk7YnL69NnBBSZBWDkF1gHWjTAXpYuAVo | 0.00 | no |

### caterpillar (Caterpillar)

Target: ondo-tokenized-assets · cohort of 5 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | caterpillar-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | caterpillar-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | caterpillar-ondo-tokenized-stock | AErxJJxGbc9cZzZoZepN62BNfg5RXns8tmEc3Zpondo | 153281.00 | yes |
| reality-ecosystem | cat-rstock | - | 0.00 | no |
| xstocks-ecosystem | caterpillar-xstock | XsRvd1meWQ9kW1SrZPa1jokQqmBoPWWjd6wGTgdp5E6 | 0.00 | no |

### airbnb (Airbnb)

Target: ondo-tokenized-assets · cohort of 5 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | airbnb-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | airbnb-ondo-tokenized-stock | 128qNYovdGv2YqayErcJgU7gDwbNVX1VuoxbtWz8ondo | 151486.00 | yes |
| reality-ecosystem | airbnb-rstock | - | 0.00 | no |
| stove-ecosystem | airbnb-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | airbnb-xstock | XscSc1zjbVizEnhCzzehJ9fzztm3WRKdn9pjmriKDuN | 0.00 | no |

### intuitive-surgical (Intuitive Surgical)

Target: ondo-tokenized-assets · cohort of 4 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | intuitive-surgical-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | intuitive-surgical-ondo-tokenized-stock | 1MGRpPrkhEsCm2GCWD3rsvEU77xTTLAzfKXeFgFondo | 151191.00 | yes |
| reality-ecosystem | intuitive-surgical-rstock | - | 0.00 | no |
| xstocks-ecosystem | intuitive-surgical-xstock | XsgBcHP3frsQGHr5EoDdoPZMANk52Y4JPg5BYx98NwL | 0.00 | no |

### aehr-test-systems (Aehr Test Systems)

Target: ondo-tokenized-assets · cohort of 4 issuers, 1 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | aehr-test-systems-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | aehr-test-systems-ondo-tokenized | ZWUSgDGQTQPGJyipzgJKcPhxgZzSBi4q6dqQbgCondo | 149214.00 | yes |
| reality-ecosystem | aehr-test-systems-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | aehr-test-systems-robinhood-token | - | 0.00 | no |

### planet-labs (Planet Labs)

Target: ondo-tokenized-assets · cohort of 4 issuers, 1 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | planet-labs-pbc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | planet-labs-ondo-tokenized | aq2zXUHqx7Zk6HSJH2GYsNajQJZj9f3dV7gAzfuondo | 149201.00 | yes |
| reality-ecosystem | planet-labs-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | planet-labs-pbc-robinhood-token | - | 0.00 | no |

### chipotle (Chipotle)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | chipotle-mexican-grill-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | chipotle-ondo-tokenized-stock | 5owVsVFSHACQuippFYdLp3qWRobp2EGcwxMmsr6ondo | 148868.00 | yes |
| reality-ecosystem | chipotle-mexican-grill-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | chipotle-mexican-grill-inc-robinhood-token | - | 0.00 | no |
| stove-ecosystem | chipotle-mexican-grill-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | chipotle-mexican-grill-xstock | XsR1ktNCRYDoDNxhaSxF6NX2HyT4ACSQBgPRLpXTWmm | 0.00 | no |

### american-airlines-group (American Airlines Group)

Target: ondo-tokenized-assets · cohort of 4 issuers, 1 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | american-airlines-group-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | american-airlines-group-ondo-tokenized-stocks | 9wYZetvT8J2ptfsRca5gzLBGvcUug38mp9yT3xaondo | 148603.00 | yes |
| reality-ecosystem | american-airlines-rstock | - | 0.00 | no |
| stove-ecosystem | american-airlines-stove-tokenized-stock | - | 0.00 | no |

### analog-devices (Analog Devices)

Target: ondo-tokenized-assets · cohort of 4 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | analog-devices-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | analog-devices-ondo-tokenized-stocks | LmTMwmZLNZszn3qpjmnbhfP12U4qWDivaEBwSBSondo | 148511.00 | yes |
| reality-ecosystem | analog-devices-rstock | - | 0.00 | no |
| xstocks-ecosystem | analog-devices-xstock | Xs3CytsvJshAYy1TQjq2o2yVWCyEGinNpvkB6f3Qs31 | 0.00 | no |

### amgen (Amgen)

Target: ondo-tokenized-assets · cohort of 4 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | amgen-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | amgen-ondo-tokenized-stocks | SS6AEWhzRrxhL2cXzKKjhFt3rCzmHHGKmFyugDTondo | 147433.00 | yes |
| reality-ecosystem | amgen-rstock | - | 0.00 | no |
| xstocks-ecosystem | amgen-xstock | XsgKwBMbv8LDzEYRgbKtyqsub6QB56PQVzgTGbiGaNe | 0.00 | no |

### global-x-uranium-etf (Global X Uranium ETF)

Target: ondo-tokenized-assets · cohort of 6 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | global-x-uranium-astock | - | 0.00 | no |
| backpack-securities-ecosystem | global-x-uranium-etf-backpack-securities | URARfsinxCRw4JpvQhuT4CxavdZXZEMjv9ZwWmWpwag | 0.00 | no |
| dinari-ecosystem | global-x-uranium-etf-dinari-tokenized-etf | - | 0.00 | no |
| ondo-tokenized-assets | global-x-uranium-etf-ondo-tokenized | EvzskrQ3vUUkiMGG1DzfSDyG6H2WCMy3v9G8fzzondo | 147428.00 | yes |
| reality-ecosystem | global-x-uranium-etf-rstock | - | 0.00 | no |
| xstocks-ecosystem | global-x-uranium-etf-xstock | Xsq9sEQjYiUTSZ55RrbHAzVfz8HotwFGrqgxkgiv4LB | 0.00 | no |

### palo-alto-networks (Palo Alto Networks)

Target: ondo-tokenized-assets · cohort of 5 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | palo-alto-networks-inc-astock | - | 0.00 | no |
| ondo-tokenized-assets | palo-alto-networks-ondo-tokenized-stock | M7hVQomhw4Q2D2op3HvBrZjHu9SryjNvD5haEZ1ondo | 147010.00 | yes |
| reality-ecosystem | palo-alto-networks-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | palo-alto-networks-inc-robinhood-token | - | 0.00 | no |
| xstocks-ecosystem | palo-alto-networks-xstock | XsQ6NfzzLH8nspjrB9X8R2K64Zz7Tnxqu12juDiMPMW | 0.00 | no |

### constellation-energy (Constellation Energy)

Target: ondo-tokenized-assets · cohort of 5 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| ondo-tokenized-assets | constellation-energy-ondo-tokenized-stock | 7NWHifsBnn9DimUeNnsHdEXkTZhXmJTiXxcCngBondo | 146692.00 | yes |
| reality-ecosystem | constellation-energy-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | constellation-energy-corporation-robinhood-token | - | 0.00 | no |
| st0x-ecosystem | constellation-energy-st0x-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | constellation-energy-corporation-xstock | Xssu2cDLdZXZYrq17frTVrb3meumRCAzEf7pXyxoWVN | 0.00 | no |

### american-express (American Express)

Target: ondo-tokenized-assets · cohort of 4 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| dinari-ecosystem | american-express-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | american-express-ondo-tokenized-stock | 1WxT6NdK7uqpfXuKpALxL2n3f7Rq61XXeHA8UM4ondo | 146520.00 | yes |
| reality-ecosystem | american-express-rstock | - | 0.00 | no |
| xstocks-ecosystem | american-express-xstock | XstYR6KGqZFchAuhHoEe4mL8W2kL9aqGW1EDBKRrmGB | 0.00 | no |

### ciena (Ciena)

Target: ondo-tokenized-assets · cohort of 5 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | ciena-astock | - | 0.00 | no |
| ondo-tokenized-assets | ciena-ondo-tokenized | cY3kDrNWP6DUZcWSQmA6Y4Nf7q5qS5kZ8zF9iLnondo | 145389.00 | yes |
| reality-ecosystem | ciena-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | ciena-corporation-robinhood-token | - | 0.00 | no |
| xstocks-ecosystem | ciena-xstock | XsE5qZhg6oL1ypWwtwXPQtW1EpFSvRmLXk9ceX9TtZx | 0.00 | no |

### intuit (Intuit)

Target: ondo-tokenized-assets · cohort of 5 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | intuit-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | intuit-ondo-tokenized-stock | CozoH5HBTyyeYSQxHcWpGzd4Sq5XBaKzBzvTtN3ondo | 145307.00 | yes |
| reality-ecosystem | intuit-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | intuit-robinhood-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | intuit-xstock | XsfodJMz7SyMNsSgATVDcbuMiQDqQoAiRTL1xuyHNUn | 0.00 | no |

### riot-platforms (Riot Platforms)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | riot-platforms-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | riot-platforms-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | riot-platforms-ondo-tokenized-stock | i6f3DvZBuLpnGSqS8x6WPeStJ7jNe5KewD6afD5ondo | 144694.00 | yes |
| reality-ecosystem | riot-platforms-rstock | - | 0.00 | no |
| stove-ecosystem | riot-platforms-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | riot-platforms-xstock | Xs31mE5EiqjSHEaiX9QDKCN6NvSGCqpJ6f1FNq2wri5 | 0.00 | no |

### applied-digital (Applied Digital)

Target: ondo-tokenized-assets · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | applied-digital-corporation-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | applied-digital-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | applied-digital-ondo-tokenized | B6WqvLGXdGqpw7qgxeb5EGiRZEYo2apWpQybjYuondo | 144083.00 | yes |
| reality-ecosystem | applied-digital-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | applied-digital-robinhood-tokenized-stock | - | 0.00 | no |
| stove-ecosystem | applied-digital-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | applied-digital-corporation-xstock | Xs2ZEuDVSQkNnXHqfqEYKVShLHpecyKfdfpEYwiHtQE | 0.00 | no |

### general-electric (General Electric)

Target: ondo-tokenized-assets · cohort of 5 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | general-electric-company-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | general-electric-ondo-tokenized-stock | aTBfDuLRqYHBiG82bHA7DzwjSDTFre2dRtGH3S5ondo | 143942.00 | yes |
| reality-ecosystem | ge-aerospace-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | ge-aerospace-robinhood-token | - | 0.00 | no |
| xstocks-ecosystem | ge-aerospace-xstock | XsfsBjSZoXXKJsxoSt8TyLYsjhBAKFaDPZTCQbFRirP | 0.00 | no |

### soundhound-ai (SoundHound AI)

Target: ondo-tokenized-assets · cohort of 5 issuers, 1 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | soundhound-ai-inc-astock | - | 0.00 | no |
| coinbase-ecosystem | soundhound-ai-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | soundhound-ai-ondo-tokenized | vE2qArmjto6VfeMngyGAnzp2ipLYeXsxiARDnnXondo | 143869.00 | yes |
| reality-ecosystem | soundhound-ai-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | soundhound-ai-inc-robinhood-token | - | 0.00 | no |

### amkor-technology (Amkor Technology)

Target: ondo-tokenized-assets · cohort of 5 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | amkor-technology-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | amkor-technology-ondo-tokenized | nvvoP8gFyY2aZp6Cxu9Qq4MQqGrMebjtCxWrYfbondo | 143729.00 | yes |
| reality-ecosystem | amkor-technology-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | amkor-technology-inc-robinhood-token | - | 0.00 | no |
| xstocks-ecosystem | amkor-technology-xstock | Xsqbg1tmAvNT5332hhX4hMSznqf2NJ1tz2cNWmAkRD3 | 0.00 | no |

### texas-instruments (Texas Instruments)

Target: ondo-tokenized-assets · cohort of 4 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| ondo-tokenized-assets | texas-instruments-ondo-tokenized | 81xLFvCzFaUM3KDxSHC75pXu3RPCeSeCbmGBY8aondo | 143605.00 | yes |
| reality-ecosystem | texas-instruments-rstock | - | 0.00 | no |
| stove-ecosystem | texas-instruments-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | texas-instruments-xstock | XsU4fHhJEFcrwNh4RYuHmWdaoCfsrWKEm4UEs3zTJwH | 0.00 | no |

### teradyne (Teradyne)

Target: ondo-tokenized-assets · cohort of 4 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| ondo-tokenized-assets | teradyne-ondo-tokenized | ahvtJqt6pkzjnYTMaCKrvjPQszSKyWraiXKvuWKondo | 143022.00 | yes |
| reality-ecosystem | teradyne-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | teradyne-inc-robinhood-token | - | 0.00 | no |
| xstocks-ecosystem | teradyne-inc-xstock | Xsbe4fwmjVQEWEPkzfyxqNdPUUK7X9dKfTJrZdDbNgx | 0.00 | no |

### rigetti-computing (Rigetti Computing)

Target: ondo-tokenized-assets · cohort of 6 issuers, 1 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | rigetti-computing-astock | - | 0.00 | no |
| coinbase-ecosystem | rigetti-computing-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | rigetti-computing-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | rigetti-computing-ondo-tokenized | dwEPNKQab3iwRmjGvZPXhAmws1W5NsQGwuXwi8oondo | 141833.00 | yes |
| reality-ecosystem | rigetti-computing-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | rigetti-computing-robinhood-tokenized-stock | - | 0.00 | no |

### sofi-technologies (SoFi Technologies)

Target: ondo-tokenized-assets · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | sofi-technologies-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | sofi-technologies-ondo-tokenized-stock | mqL8yXQpeSvc7NgrAtLLPtRvUiWyLoG5RWLv16iondo | 140719.00 | yes |
| reality-ecosystem | sofi-technologies-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | sofi-technologies-robinhood-tokenized-stock | - | 0.00 | no |
| stove-ecosystem | sofi-technologies-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | sofi-technologies-xstock | Xsipo31rLh5EqPMR2cArn6kVPAD83C6rxbmCrT9Wu5u | 0.00 | no |

### sharplink-gaming-inc (SharpLink Gaming)

Target: ondo-tokenized-assets · cohort of 4 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| dinari-ecosystem | sharplink-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | sharplink-gaming-inc-ondo-tokenized-stock | iLDu2jjp2i3Uqc2Vm7K7GLiUj3hR4Un49MtD7c4ondo | 140667.00 | yes |
| reality-ecosystem | sharplink-rstock | - | 0.00 | no |
| xstocks-ecosystem | sharplink-gaming-xstock | XsEoih2x6nZuUjFwzGoba6MFmtzCkzW2c4YAm6baQbq | 0.00 | no |

### servicenow (ServiceNow)

Target: ondo-tokenized-assets · cohort of 7 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| anchored-ecosystem | servicenow-astock | - | 0.00 | no |
| coinbase-ecosystem | servicenow-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | servicenow-ondo-tokenized-stock | G7pTVoSECz5RQWubEnTP7AC83KHUsSyoiqYR1R2ondo | 140495.00 | yes |
| reality-ecosystem | servicenow-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | servicenow-robinhood-tokenized-stock | - | 0.00 | no |
| stove-ecosystem | servicenow-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | servicenow-xstock | XsBnEFd2EtpwBRNVfN8qLZcVUnuqXRaGCSEEFChLfxL | 0.00 | no |

### coupang (Coupang)

Target: ondo-tokenized-assets · cohort of 5 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | coupang-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | coupang-ondo-tokenized-stocks | NKyzy31w2J7odLb2CW3Ft4fpKXkW3LBt1pvpkVLondo | 139295.00 | yes |
| reality-ecosystem | coupang-rstock | - | 0.00 | no |
| stove-ecosystem | coupang-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | coupang-xstock | XsoVbMATH8hMemisZZvGCc9YEkve3Yiirr2VtinKTuw | 0.00 | no |

### redwire (Redwire)

Target: ondo-tokenized-assets · cohort of 4 issuers, 1 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | redwire-corporation-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | redwire-ondo-tokenized | E6KSaqjvqe2HiUpbEweRxLK4RimQddigm95H9Jaondo | 139149.00 | yes |
| reality-ecosystem | redwire-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | redwire-robinhood-tokenized-stock | - | 0.00 | no |

### nuscale-power (NuScale Power)

Target: ondo-tokenized-assets · cohort of 5 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | nuscale-power-corporation-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | nuscale-power-ondo-tokenized | bGy2covWNf5qyzoNdV1pWXuLmFi6Dq927o7JXzWondo | 138089.00 | yes |
| reality-ecosystem | nuscale-power-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | nuscale-power-corporation-robinhood-token | - | 0.00 | no |
| xstocks-ecosystem | nuscale-power-corporation-xstock | XsrwdnwLHjVnyy7fgE2Pdwjp3czEm73jPjkSC5xzUBw | 0.00 | no |

### procter-gamble (Procter & Gamble)

Target: ondo-tokenized-assets · cohort of 5 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| dinari-ecosystem | procter-gamble-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | procter-gamble-ondo-tokenized-stock | GZ8v4NdSG7CTRZqHMgNsTPRULeVi8CpdWd9wZY8ondo | 122184.00 | yes |
| reality-ecosystem | procter-gamble-rstock | - | 0.00 | no |
| stove-ecosystem | procter-gamble-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | procter-gamble-xstock | XsYdjDjNUygZ7yGKfQaB6TxLh2gC6RRjzLtLAGJrhzV | 13855.22 | yes |

### starbucks (Starbucks)

Target: ondo-tokenized-assets · cohort of 4 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| dinari-ecosystem | starbucks-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | starbucks-ondo-tokenized-stock | iPFqjcZQTNMNXA4kbShbMhfAVD8yr8Uq9UtXMV6ondo | 122771.00 | yes |
| reality-ecosystem | starbucks-rstock | - | 0.00 | no |
| xstocks-ecosystem | starbucks-xstock | Xs9gd8SGbYQn9kkUYQayn46BdqQbvvUshEF6ZpRAzM7 | 0.00 | no |

### pfizer (Pfizer)

Target: xstocks-ecosystem · cohort of 8 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | pfizer-backpack-securities | PFER6ENqP8r8NF3CqVt4mFowxsin3V5MLidBNQFCC3x | 0.00 | no |
| coinbase-ecosystem | pfizer-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | pfizer-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | pfizer-ondo-tokenized-stock | Gwh9fPsX1qWATXy63vNaJnAFfwebWQtZaVmPko6ondo | 0.00 | no |
| reality-ecosystem | pfizer-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | pfizer-inc-robinhood-token | - | 0.00 | no |
| stove-ecosystem | pfizer-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | pfizer-xstock | XsAtbqkAP1HJxy7hFDeq7ok6yM43DQ9mQ1Rh861X8rw | 109973.00 | yes |

### lockheed (Lockheed)

Target: ondo-tokenized-assets · cohort of 6 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | lockheed-martin-backpack-securities | LMT3i1BHgixFqPUgcyteJhnEz2dpy9i3cYy4pi9BoeV | 0.00 | no |
| dinari-ecosystem | lockheed-martin-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | lockheed-ondo-tokenized-stock | EoReHwUnGGekbXFHLj5rbCVKiwWqu32GrETMfw4ondo | 90380.00 | yes |
| reality-ecosystem | lockheed-martin-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | lockheed-martin-corp-robinhood-token | - | 0.00 | no |
| xstocks-ecosystem | lockheed-martin-xstock | XssULacY8D3z3a8HoQuLid8wdJHcZLGpSST9MkNFzox | 0.00 | no |

### terawulf (Terawulf)

Target: backpack-securities-ecosystem · cohort of 8 issuers, 3 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | terawulf-backpack-securities | WULFeyfrj1VJKD9HhRTcW8R4g5HefUA11HDEdBv2WxD | 27350.00 | yes |
| coinbase-ecosystem | terawulf-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | terawulf-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | terawulf-ondo-tokenized | exYfSJt6Fgfhfnp3bAD4roYy97hLF9npjYaLyEXondo | 0.00 | no |
| reality-ecosystem | terawulf-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | terawulf-inc-robinhood-token | - | 0.00 | no |
| stove-ecosystem | terawulf-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | terawulf-xstock | XsuwUbQSzCJN2wZabD1Gxf1MER2Ypa7hMzVMYB2WawJ | 0.00 | no |

### vanguard-total-stock-market-etf (Vanguard Total Stock Market ETF)

Target: xstocks-ecosystem · cohort of 4 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| ondo-tokenized-assets | vanguard-total-stock-market-etf-ondo-tokenized | jCCU4GwukjNxAXJowG2S4KCrr5g6YyUB61WHYvGondo | 0.00 | no |
| reality-ecosystem | vanguard-total-stock-market-etf-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | vanguard-morningstar-total-stock-market-etf-robinhood-token | - | 0.00 | no |
| xstocks-ecosystem | vanguard-xstock | XsssYEQjzxBCFgvYFFNuhJFBeHNdLWYeUSP8F45cDr9 | 17322.83 | yes |

### home-depot (Home Depot)

Target: xstocks-ecosystem · cohort of 4 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| dinari-ecosystem | home-depot-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | home-depot-ondo-tokenized-stock | MtEXKVN3Pcggy8MPA3eJr15H6SK3RXheScqj9qtondo | 0.00 | no |
| reality-ecosystem | home-depot-rstock | - | 0.00 | no |
| xstocks-ecosystem | home-depot-xstock | XszjVtyhowGjSC5odCqBpW1CtXXwXjYokymrk7fGKD3 | 15389.89 | yes |

### pepsico (PepsiCo)

Target: xstocks-ecosystem · cohort of 5 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| coinbase-ecosystem | pepsico-inc-coinbase-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | pepsico-ondo-tokenized-stock | gud6b3fYekjhMG5F818BALwbg2vt4JKoow59Md9ondo | 0.00 | no |
| reality-ecosystem | pepsico-rstock | - | 0.00 | no |
| stove-ecosystem | pepsico-stove-tokenized-stock | - | 0.00 | no |
| xstocks-ecosystem | pepsico-xstock | Xsv99frTRUeornyvCfvhnDesQDWuvns1M852Pez91vF | 14808.79 | yes |

### snap (Snap)

Target: backpack-securities-ecosystem · cohort of 6 issuers, 2 Solana-deployed.

| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |
|---|---|---|---|---|
| backpack-securities-ecosystem | snap-backpack-securities | SNAPcESrvnH8yUdgeMF6xm1hym9b6hW6s8YeqeHdZFz | 11827.82 | yes |
| coinbase-ecosystem | snap-inc-coinbase-tokenized-stock | - | 0.00 | no |
| dinari-ecosystem | snap-dinari-tokenized-stock | - | 0.00 | no |
| ondo-tokenized-assets | snap-ondo-tokenized | a2cXfonVgQ6cKB4Lm8YZsPry39VZSA562bwmRSiondo | 0.00 | no |
| reality-ecosystem | snap-inc-rstock | - | 0.00 | no |
| robinhood-chain-stocks-ecosystem | snap-inc-robinhood-token | - | 0.00 | no |

## Shortlisted but ineligible

| RWA | Issuers | Solana issuers | Reason |
|---|---|---|---|
| hewlett-packard-enterprise | 6 | 2 | SOLANA_TARGET_REQUIRED |
| mongodb | 5 | 1 | SOLANA_TARGET_REQUIRED |
| zoom | 5 | 1 | SOLANA_TARGET_REQUIRED |
| wendy-s | 7 | 3 | SOLANA_TARGET_REQUIRED |
| applovin | 6 | 2 | SOLANA_TARGET_REQUIRED |
| crowdstrike | 6 | 2 | SOLANA_TARGET_REQUIRED |
| rocket-lab | 10 | 3 | SOLANA_TARGET_REQUIRED |
| fluence-energy | 6 | 2 | SOLANA_TARGET_REQUIRED |
| goldman-sachs | 5 | 2 | SOLANA_TARGET_REQUIRED |
| ishares-bitcoin-trust | 4 | 1 | SOLANA_TARGET_REQUIRED |
| ishares-0-3-month-treasury-bond-etf | 5 | 2 | SOLANA_TARGET_REQUIRED |
| galaxy-digital | 6 | 2 | SOLANA_TARGET_REQUIRED |
| ishares-russell-2000-etf | 5 | 2 | SOLANA_TARGET_REQUIRED |
| mercadolibre | 4 | 1 | SOLANA_TARGET_REQUIRED |
| figma-ord-shs | 6 | 2 | SOLANA_TARGET_REQUIRED |
| abbott | 5 | 2 | SOLANA_TARGET_REQUIRED |
| abbvie | 4 | 2 | SOLANA_TARGET_REQUIRED |
| abrdn-physical-palladium-shares-etf | 4 | 2 | SOLANA_TARGET_REQUIRED |
| abrdn-physical-platinum-shares-etf | 4 | 2 | SOLANA_TARGET_REQUIRED |
| amphenol | 4 | 2 | SOLANA_TARGET_REQUIRED |
| apollo-global-management | 4 | 2 | SOLANA_TARGET_REQUIRED |
| atlassian | 4 | 1 | SOLANA_TARGET_REQUIRED |
| aurora-innovation | 5 | 2 | SOLANA_TARGET_REQUIRED |
| axon-enterprise | 4 | 1 | SOLANA_TARGET_REQUIRED |
| bitgo-holdings | 4 | 2 | SOLANA_TARGET_REQUIRED |
| blackstone | 4 | 1 | SOLANA_TARGET_REQUIRED |
| block | 6 | 2 | SOLANA_TARGET_REQUIRED |
| booking | 4 | 1 | SOLANA_TARGET_REQUIRED |
| bullish | 4 | 2 | SOLANA_TARGET_REQUIRED |
| c3-ai | 4 | 2 | SOLANA_TARGET_REQUIRED |
| carvana | 5 | 2 | SOLANA_TARGET_REQUIRED |
| cipher-mining | 5 | 1 | SOLANA_TARGET_REQUIRED |
| cleanspark | 4 | 1 | SOLANA_TARGET_REQUIRED |
| cognizant-technology-solutions | 4 | 1 | SOLANA_TARGET_REQUIRED |
| comcast | 4 | 1 | SOLANA_TARGET_REQUIRED |
| datadog | 4 | 1 | SOLANA_TARGET_REQUIRED |
| digitalOcean-holdings | 4 | 1 | SOLANA_TARGET_REQUIRED |
| doordash | 4 | 2 | SOLANA_TARGET_REQUIRED |
| fidelity-national-information-services | 4 | 1 | SOLANA_TARGET_REQUIRED |
| figure-technology-solutions | 4 | 1 | SOLANA_TARGET_REQUIRED |
| firefly-aerospace | 4 | 1 | SOLANA_TARGET_REQUIRED |
| fiserv | 4 | 1 | SOLANA_TARGET_REQUIRED |
| ford-motor | 5 | 2 | SOLANA_TARGET_REQUIRED |
| gemini-space-station | 4 | 1 | SOLANA_TARGET_REQUIRED |
| global-x-robotics-artificial-intelligence-etf | 4 | 1 | SOLANA_TARGET_REQUIRED |
| grindr | 5 | 2 | SOLANA_TARGET_REQUIRED |
| halliburton | 4 | 2 | SOLANA_TARGET_REQUIRED |
| hertz-global-holdings | 4 | 2 | SOLANA_TARGET_REQUIRED |
| hp | 4 | 1 | SOLANA_TARGET_REQUIRED |
| huntington-ingalls-industries | 4 | 2 | SOLANA_TARGET_REQUIRED |
| hut-8 | 4 | 1 | SOLANA_TARGET_REQUIRED |
| ishares-20-year-treasury-bond-etf | 4 | 1 | SOLANA_TARGET_REQUIRED |
| ishares-us-aerospace-and-defense-etf | 4 | 2 | SOLANA_TARGET_REQUIRED |
| jabil | 4 | 2 | SOLANA_TARGET_REQUIRED |
| janus-henderson-aaa-clo-etf | 4 | 2 | SOLANA_TARGET_REQUIRED |
| johnson-johnson | 7 | 3 | SOLANA_TARGET_REQUIRED |
| kla | 5 | 2 | SOLANA_TARGET_REQUIRED |
| kratos-defense-and-security-solutions | 4 | 1 | SOLANA_TARGET_REQUIRED |
| lululemon | 5 | 2 | SOLANA_TARGET_REQUIRED |
| macom-technology-solutions-holdings | 4 | 2 | SOLANA_TARGET_REQUIRED |
| merck | 5 | 2 | SOLANA_TARGET_REQUIRED |
| newmont | 4 | 2 | SOLANA_TARGET_REQUIRED |
| nextera-energy | 4 | 2 | SOLANA_TARGET_REQUIRED |
| nio | 4 | 1 | SOLANA_TARGET_REQUIRED |
| on-semiconductor | 5 | 2 | SOLANA_TARGET_REQUIRED |
| onto-innovation | 4 | 2 | SOLANA_TARGET_REQUIRED |
| opendoor-technologies | 5 | 2 | SOLANA_TARGET_REQUIRED |
| permian-resources | 4 | 1 | SOLANA_TARGET_REQUIRED |
| pg-e | 4 | 2 | SOLANA_TARGET_REQUIRED |
| pinterest | 4 | 2 | SOLANA_TARGET_REQUIRED |
| quanta-services | 4 | 2 | SOLANA_TARGET_REQUIRED |
| rockwell-automation | 4 | 2 | SOLANA_TARGET_REQUIRED |
| southwest-airlines | 4 | 2 | SOLANA_TARGET_REQUIRED |
| steel-dynamics | 4 | 2 | SOLANA_TARGET_REQUIRED |
| strive | 4 | 1 | SOLANA_TARGET_REQUIRED |
| strive-preferred | 4 | 2 | SOLANA_TARGET_REQUIRED |
| ups | 4 | 2 | SOLANA_TARGET_REQUIRED |
| verizon | 4 | 2 | SOLANA_TARGET_REQUIRED |
| vertex-pharmaceuticals | 4 | 2 | SOLANA_TARGET_REQUIRED |
| visa | 6 | 2 | SOLANA_TARGET_REQUIRED |
| wells-fargo | 4 | 2 | SOLANA_TARGET_REQUIRED |
| whitefiber | 5 | 2 | SOLANA_TARGET_REQUIRED |
| yum-brands | 4 | 1 | SOLANA_TARGET_REQUIRED |

## Not shortlisted (pre-filter)

Failed the ≥ 4 issuers / ≥ 1 Solana address pre-filter from cohort details alone; no markets or ticker calls were spent on them.

| RWA | Asset type | Issuers | Solana issuers | Reason |
|---|---|---|---|---|
| 1-800-flowers-com | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| 2x-bitcoin-strategy-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| 2x-ether-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| 3m | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| RELIANCE INDUSTRIES | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| aaon | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ab-ultra-short-income-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| abcellera-biologics | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| abercrombie-fitch | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| abivax-s-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| abrdn-physical-precious-metals-basket-shares-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| abrdn-physical-silver-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| absci | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| accelink-technologies | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| accenture | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| aci-worldwide | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| acm-research | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| acuity-brands | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| adecoagro | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| advanced-drainage-systems | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| advanced-energy-industries | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| advanced-micro-fabrication-equipment | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| advantest | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| aecom | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| aegon-ltd | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| aercap-holdings-n-v | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| aerovironment | stock | 3 | 0 | INSUFFICIENT_ISSUERS |
| affiliated-managers-group | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| affirm-holdings | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| aflac | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| agilent-technologies | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| agnc-investment-corp | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| agnico-eagle | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| agree-realty-corporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| aia | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| air-products-and-chemicals | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ajinomoto | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| akamai-technologies | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| akeso | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| alamos-gold-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| albemarle | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| alchip-technologies | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| alcoa | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| alcon | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| alibaba-group | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| align-technology | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| alkermes-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| allegion-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| allegro-microsystems | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| alliant-energy | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| allient | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| allison-transmission-holdings | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| allstate | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| ally-financial | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| alnylam-pharmaceuticals | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| alpha-and-omega-semiconductor | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| alpha-architect-1-3-month-box-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| alphabet-class-c | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| altria | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| aluminium-futures | commodity | 0 | 0 | INSUFFICIENT_ISSUERS |
| ambarella | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| amber | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| ambev-s-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| amcor | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| amentum-holdings | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| amer-sports | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| ameren | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| american-bitcoin | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| american-eagle-outfitters | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| american-electric-power | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| american-financial-group | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| american-healthcare-reit | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| american-homes-4-rent | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| american-international | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| american-tower | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| american-water-works | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ameriprise-financial | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ametek | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| amplify-cwp-enhanced-dividend-income-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| amplify-junior-silver-miners-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| amplitech-group | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| amprius-technologies | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| amrize-group | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| anduril-pre-ipo | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| anglogold-ashanti | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| anheuser-busch-inbev-sa | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| anhui-tongguan-copper-foil-group | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| annaly-capital-management | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| anta-sports-products | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| antero-midstream-corporation | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| antero-resources-corporation | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| anthropic-pre-ipo | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| aon-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| apa | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| api | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| applied-industrial-technologies | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| aptiv-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| aramark | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| arcelormittal-s-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| arch-capital-group-ltd | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| archer-aviation | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| archer-daniels-midland | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ares-capital | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| ares-management | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| argenx-se | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| ark-21-bitcoin-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| ark-autonomous-technology-robotics-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| ark-innovation-etf | etf | 2 | 0 | INSUFFICIENT_ISSUERS |
| ark-space-defense-innovation-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| arqit-quantum | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| arrow-electronics | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| arrowhead-pharmaceuticals | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| arteris | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| arthur-j-gallagher | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| arxis | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| ascendis-pharma-a-s | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| ase-technology | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| ase-technology-holding | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| asia-vital-components | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| asmpt | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| assurant | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| astrazeneca | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| astrotech | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| at-t | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| ati | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| atkore | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| atmos-energy | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| autodesk | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| autoliv | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| automatic-data-processing | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| autozone | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| avalonbay-communities | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| avery-dennison | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| axcelis-technologies | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| axe-compute | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| axsome-therapeutics | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| b2gold | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| baidu | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| bain-capital-specialty-finance | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| baker-hughes | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| bakkt | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| ball | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| banco-bradesco | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| banco-bradesco-s-a-pref | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| banco-de-chile | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| banco-santander-brasil-s-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| banco-santander-chile | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| banco-santander-sa | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| bancolombia-s-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| bank-of-china | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| bank-of-communications | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| bank-of-new-york-mellon | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| barings-bdc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| barrick-mining | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| baxter-international-inc | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| bce-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| becton-dickinson | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| beigene-ltd | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| bending-spoons | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| bentley-systems-incorporated | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| beone-medicines-ag-beigene | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| best-buy | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| better-home-finance-holding-co | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| beyond-meat | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| bhp-group | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| bigbear-ai-holdings | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| bilibili | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| bio-techne-corporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| biogen | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| biomarin-pharmaceutical-inc | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| biontech-se | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| bit-digital | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| bitdeer-technologies | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| bitfufu | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| bitwise-bitcoin-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| biwin-storage-technology | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| bizlink | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| bj-s-wholesale-club | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| blacksky-technology | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| blackstone-secured-lending-fund | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| blink-charging | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| blue-owl-capital | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| blue-owl-capital-inc | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| bluefocus-intelligent-communications | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| boc-hong-kong | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| boe-technology | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| boot-barn-holdings | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| borgwarner | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| boston-scientific | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| boyd-gaming | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| bp-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| breakwave-tanker-shipping-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| brera | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| bridgebio-pharma | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| brightspring-health-services | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| brinker-international | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| bristol-myers-squibb | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| british-american-tobacco | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| brixmor-property-group-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| broadridge-financial-solutions | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| brookfield | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| brookfield-asset-management | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| brookfield-infrastructure-partners-l-p | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| brookfield-renewable-corporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| brookfield-renewable-partners-l-p | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| brookfield-wealth-solutions-ltd | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| brown-brown | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| brown-forman-corporation-class-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| brown-forman-corporation-class-b | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| bruker-corporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| budweiser-brewing-co-apac | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| bunge | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| burlington-stores | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| bwx-technologies | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| bxp-boston-properties | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| byd | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| c-h-robinson-worldwide | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| caci-international-inc | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| cadence-design-systems | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| cambricon-technologies | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| cambridge-industries-group | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| camden-property-trust | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| cameco | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| camtek | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| canadian-national-railway | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| canadian-natural-resources | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| canadian-solar | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| cantor-equity-partners-i | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| capital-one | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| capital-southwest | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| capricor-therapeutics | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| cardinal-health | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| caretrust-reit | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| caris-life-sciences | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| carlisle-companies | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| carlyle-secured-lending | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| carnival-corporation | stock | 4 | 0 | SOLANA_TARGET_REQUIRED |
| carpenter-technology | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| carrier-global | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| casey-s-general-stores | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| cathay-pacific-airways | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| cava-group | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| cboe-global-markets | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| cbre | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| cdw | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| cea-industries | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| celestica | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| celltrion | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| celsius | stock | 4 | 0 | SOLANA_TARGET_REQUIRED |
| cemex-s-a-b-de-c-v | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| cencora | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| cenovus-energy-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| centene | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| centerpoint-energy | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ceva | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| cf-industries | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| cgi-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| chaince-digital-holdings-inc-adr | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| chaozhou-three-circle | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| chargepoint-holdings | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| charles-river-laboratories-international | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| charles-schwab | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| charter-communications | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| check-point-software-technologies-ltd | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| cheesecake-factory | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| cheniere-energy | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| cheniere-energy-partners-lp | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| chery-automobile | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| chewy | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| chime-financial | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| china-construction-bank | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| china-hongqiao | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| china-jushi | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| china-life-insurance | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| china-longyuan-power | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| china-mengniu-dairy | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| china-merchants-port | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| china-molybdenum-cmoc | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| china-overseas-land-investment | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| china-petroleum-chemical | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| china-resources-beer-holdings | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| china-resources-land | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| china-resources-mixc-lifestyle-services | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| china-resources-power | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| china-shenhua-energy | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| china-shenhua-energy-company | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| china-taiping-insurance | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| china-yangtze-power | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| chow-tai-fook-jewellery | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| chubb-ltd | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| chunghwa-telecom-co-ltd | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| church-dwight | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| cincinnati-financial | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| cintas | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| citic | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| citigroup | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| citizens-financial | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ck-asset | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| ck-hutchison | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| ck-infrastructure | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| clean-harbors | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| clear-secure | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| clearwater-paper | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| cleveland-cliffs | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| clorox | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| clover-health-investments | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| clp | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| cme-group | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| cms-energy | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| cna-financial-corporation | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| cnh-industrial-n-v | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| coca-cola-consolidated | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| coca-cola-europacific | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| coca-cola-femsa-sab-de-cv | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| coeur-mining | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| cognex | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| cohu | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| coinshares-bitcoin-etf-common-of-beneficial-interest | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| colgate-palmolive | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| columbia-banking-system | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| comfort-systems-usa | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| companhia-de-saneamento-basico-do-estado-de-sao-paulo-sabesp | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| companhia-energetica-de-minas-gerais-cemig | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| companhia-paranaense-de-energia-copel | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| conocophillips | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| consolidated-edison | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| constellation-brands | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| contemporary-amperex-technology-catl | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| contemporary-amperex-technology-catl-h-shares | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| copart | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| copper-futures | commodity | 0 | 0 | INSUFFICIENT_ISSUERS |
| corcept-therapeutics-incorporated | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| core-main | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| core-scientific | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| corebridge-financial | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| corgi-lithography-semiconductor-photonics-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| corpay | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| corteva | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| cosco-shipping | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| costar | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| crane-company | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| credicorp | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| crh-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| crispr-therapeutics | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| critical-metals | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| crocs | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| crown-castle | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| crown-holdings | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| crude-oil-brent-futures | commodity | 0 | 0 | INSUFFICIENT_ISSUERS |
| crude-oil-wti-futures | commodity | 0 | 0 | INSUFFICIENT_ISSUERS |
| csop-samsung-electronics-daily-2x-leveraged-product | etf | 0 | 0 | INSUFFICIENT_ISSUERS |
| csop-sk-hynix-daily-max-2x-leveraged-product | etf | 0 | 0 | INSUFFICIENT_ISSUERS |
| cspc-pharmaceutical | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| csx | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| cubesmart | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| cullen-frost-bankers | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| cummins | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| currenc-group-inc | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| curtiss-wright | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| cvs-health | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| cxmt | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| cypherpunk-technologies | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| cytokinetics-incorporated | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| d-r-horton | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| danaher | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| dangote-petroleum-refinery-and-petrochemicals-fze-pre-ipo | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| darden-restaurants | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| darling-ingredients-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| dave-and-buster-s-entertainment | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| davita-inc | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| deckers-outdoor | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| deepexi-technology | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| deere | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| defi-development-corp | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| defiance-ai-power-infrastructure-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| defiance-daily-target-2x-long-avgo-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| defiance-daily-target-2x-long-ionq-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| defiance-daily-target-2x-long-iren-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| defiance-daily-target-2x-long-mrna-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| defiance-daily-target-2x-long-rklb-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| defiance-daily-target-2x-short-mu-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| defiance-quantum-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| delta-air-lines | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| delta-electronics | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| denison-mines | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| destiny-tech100 | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| deutsche-bank-ag | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| devon-energy | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| dexcom | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| diageo-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| diamondback-energy | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| dick-s-sporting-goods | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| digi-power-x | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| digital-realty-trust | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| direxion-daily-20-year-treasury-bull-3x-etf | etf | 2 | 0 | INSUFFICIENT_ISSUERS |
| direxion-daily-aapl-bull-2x-etf | etf | 0 | 0 | INSUFFICIENT_ISSUERS |
| direxion-daily-amzn-bull-2x-etf | etf | 0 | 0 | INSUFFICIENT_ISSUERS |
| direxion-daily-avgo-bull-2x-shares | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| direxion-daily-financial-bear-3x-shares-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| direxion-daily-financial-bull-3x-shares-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| direxion-daily-ftse-china-bear-3x-etf | etf | 2 | 0 | INSUFFICIENT_ISSUERS |
| direxion-daily-ftse-china-bull-3x-etf | etf | 2 | 0 | INSUFFICIENT_ISSUERS |
| direxion-daily-googl-bull-2x-etf | etf | 0 | 0 | INSUFFICIENT_ISSUERS |
| direxion-daily-meta-bull-2x-etf | etf | 0 | 0 | INSUFFICIENT_ISSUERS |
| direxion-daily-msci-south-korea-bull-3x-etf | etf | 3 | 1 | INSUFFICIENT_ISSUERS |
| direxion-daily-msft-bull-2x-etf | etf | 0 | 0 | INSUFFICIENT_ISSUERS |
| direxion-daily-mu-bull-2x-shares | etf | 3 | 1 | INSUFFICIENT_ISSUERS |
| direxion-daily-s-p-500-bull-3x-etf | etf | 0 | 0 | INSUFFICIENT_ISSUERS |
| direxion-daily-s-p-biotech-bear-3x-shares-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| direxion-daily-s-p-biotech-bull-3x-shares-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| direxion-daily-small-cap-bear-3x-shares-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| direxion-daily-small-cap-bull-3x-etf | etf | 2 | 0 | INSUFFICIENT_ISSUERS |
| direxion-shares-etf-trust-direxion-daily-tsla-bull-2x-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| disco-corporation | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| docusign | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| dollar-general | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| dollar-tree | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| dominion-energy | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| domino-s-pizza | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| donaldson-company | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| doosan-enerbility | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| dover | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| dow | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| dr-reddy-s-laboratories-limited | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| draftkings | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| dt-midstream | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| dte-energy | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| duke-energy | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| duolingo | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| dupont-de-nemours | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| dutch-bros-inc | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| dycom-industries | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| dynatrace | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| e-l-f-beauty | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| east-west-bancorp | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| eastgroup-properties | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| eastman-kodak | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| eaton | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| ebay | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| echostar | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| ecolab | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ecopetrol-sa | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| edison-international | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| edwards-lifesciences | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| elanco-animal-health | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| elbit-systems-ltd | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| element-solutions-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| elevance-health | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| elite-material | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| embraer-s-a-adr | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| emcor | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| emera-incorporated | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| emerson-electric | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| enbridge | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| encompass-health-corporation | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| energy-fuels | stock | 2 | 2 | INSUFFICIENT_ISSUERS |
| energy-transfer | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| energys-group | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| enhanced-group | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| eni-spa | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| enlight-renewable-energy-ltd | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| enlivex-therapeutics | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| enn-energy | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| enphase-energy | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| entegris | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| entergy | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| eog-resources | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| eoptolink-technology | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| eqt | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| equifax | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| equitable | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| equity-lifestyle-properties | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| erasca | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| erie-indemnity-company | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| ero-copper | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| erock | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| essential-utilities | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| essex-property-trust | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| etoro-group | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| evercore | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| everest | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| evergy | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| everpure | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| eversource-energy | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| exelixis | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| exelon | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| exodus-movement | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| expand-energy | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| expedia | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| expeditors-international-of-washington | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| extra-space-storage | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| extreme-networks | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| f5 | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| fabrinet | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| factset-research-systems-inc | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| fair-isaac | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| fanuc | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| fast-retailing | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| fastenal | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| fastly | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| federal-realty-investment-trust | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| fedex | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| fedex-freight | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ferguson-enterprises | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| fermi | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| ferrari | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| ferrovial-se | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| fgi-industries | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| fidelity-aaa-clo | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| fidelity-national-financial | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| fidelity-solana-fund | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| fidelity-total-bond-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| fidelity-wise-origin-bitcoin-fund | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| fifth-third-bancorp | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| first-citizens-bancshares | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| first-horizon | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| first-industrial-realty-trust | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| first-majestic-silver | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| first-solar | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| first-trust-global-tactical-commodity-strategy-fund | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| first-trust-nasdaq-cybersecurity-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| firstcash-holdings | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| firstenergy | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| five-below | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| flex | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| flowserve-corporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| flutter-entertainment-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| fmc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| fold-holdings | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| fomento-economico-mexicano-femsa | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| forbright | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| forgent-power-solutions | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| formfactor | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| formula-one-group-liberty-media-class-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| fortinet | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| fortis-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| fortive | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| forward-industries | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| fox-corporation-class-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| fox-corporation-class-b | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| foxconn-industrial-internet | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| franco-nevada | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| franklin-bitcoin-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| franklin-clearbridge-enhanced-income | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| franklin-focused-growth-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| franklin-ftse-south-korea-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| franklin-high-yield-corporate-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| franklin-income-equity-focus-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| franklin-intelligent-machines | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| franklin-resources | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| franklin-responsibly-sourced-gold-etf | etf | 3 | 2 | INSUFFICIENT_ISSUERS |
| franklin-senior-loan | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| franklin-small-cap-enhanced | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| franklin-u-s-equity-index | etf | 2 | 2 | INSUFFICIENT_ISSUERS |
| franklin-u-s-mid-cap-multi-factor | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| franklin-us-core-bond-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| franklin-us-equity-bitcoin-drip-index-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| franklin-us-large-cap-multifactor-index-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| franklin-us-treasury-bond-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| freedom-holding-corp | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| fresenius-medical-care-ag | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| fs-kkr-capital | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| ftai-aviation | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| fuelcell-energy | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| fujikura | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| full-truck-alliance-co-ltd-adm | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| fundrise-innovation-fund | stock | 2 | 2 | INSUFFICIENT_ISSUERS |
| furukawa-electric | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| futu-holdings | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| galaxy-entertainment | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| gaming-and-leisure-properties | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| gap | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| garmin-ltd | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| gartner | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| ge-healthcare-technologies | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| geely-automobile | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| gen-digital | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| genedx-holdings | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| generac-holdings | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| general-dynamics | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| general-mills | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| general-motors | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| genmab-a-s | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| genscript-biotech | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| genuine-parts | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| gerdau-s-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| gfl-environmental-inc | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| gigadevice-semiconductor | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| gildan-activewear-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| gilead-sciences | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| gitlab | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| glaukos-corporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| glaxosmithkline | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| global-payments | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| global-unichip-guc | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| global-x-artificial-intelligence-technology-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| global-x-blockchain-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| global-x-data-center-digital-infrastructure-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| global-x-dax-germany | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| global-x-defense-tech-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| global-x-lithium-battery-tech-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| global-x-msci-argentina-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| global-x-nasdaq-100-covered-call-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| global-x-s-p-500-covered-call-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| global-x-silver-miners-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| global-x-space-tech-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| global-x-us-infrastructure-development-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| globalfoundries | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| globalstar | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| globalwafers | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| globe-life | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| globus-medical | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| godaddy-inc | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| gold-circuit-electronics | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| gold-fields-limited | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| goldman-sachs-bdc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| golub-capital-bdc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| goodyear-tire-rubber | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| gopro | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| gpgi | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| grab-holdings | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| graco | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| grail | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| graniteshares-2x-long-coin-daily-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| graniteshares-2x-long-dell-daily-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| graniteshares-2x-long-intc-daily-etf | etf | 3 | 1 | INSUFFICIENT_ISSUERS |
| graniteshares-2x-long-mrvl-daily-etf | etf | 3 | 1 | INSUFFICIENT_ISSUERS |
| graniteshares-2x-long-nvda-daily-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| graniteshares-2x-long-sk-hynix-daily-etf | etf | 2 | 0 | INSUFFICIENT_ISSUERS |
| graniteshares-2x-short-coin-daily-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| graniteshares-2x-short-sk-hynix-daily-etf | etf | 3 | 0 | INSUFFICIENT_ISSUERS |
| graniteshares-etf-trust-graniteshares-2x-short-nvda-daily-etf | etf | 3 | 0 | INSUFFICIENT_ISSUERS |
| grayscale-bitcoin-trust-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| grayscale-ethereum-staking-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| grayscale-zcash-trust-zec | etf | 0 | 0 | INSUFFICIENT_ISSUERS |
| groupon-inc-common-stock | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| grupo-aeroportuario-del-pacifico-s-a-b-de-c-v | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| guangdong-fenghua-advanced-technology | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| guardant-health | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| guidewire-software | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| h-world-group-limited-huazhu | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| haidilao-international | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| haier-smart-home | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| haleon-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| halozyme-therapeutics | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| hana-financial-group | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| hanmi-semiconductor | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| hanwha-aerospace | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| harley-davidson | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| harmonic | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| harmony-gold-mining-company-limited | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| hasbro | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| hashdex-commodities-trust | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| hca-healthcare | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| hd-hyundai-heavy-industries | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| hdfc-bank | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| health-care-select-sector-spdr-fund | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| healthpeak-properties | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| hecla-mining-company | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| heico-common-stock | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| heico-corporation-class-a | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| helius-medical-technologies | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| henderson-land-development | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| hengtong-optic-electric | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| henry-schein | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| hercules-capital | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| hesai-group | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| hf-sinclair-corporation | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| hgtech | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| hilton-worldwide | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| himax-technologies | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| hitachi | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| hive-digital-technologies | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| homwet-aerospace | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| honda-motor-co-ltd | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| honeywell | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| honeywell-aerospace | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| hong-kong-and-china-gas | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| hong-kong-exchanges-and-clearing | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| horizon-robotics | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| hormel-foods-corporation | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| host-hotels-resorts | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| houlihan-lokey | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| hpsp | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| hsbc-holdings | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| hua-hong-grace-semiconductor | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| hubbell | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| hubspot | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| hudbay-minerals-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| humana | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| huntington-bancshares | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| hyatt-hotels | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| hygon-information-technology | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| hyperliquid-strategies | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| hyundai-mobis | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| hyundai-motor | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| ibiden | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| iboxx-high-yield-corporate-bond-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| ichor-holdings | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| icon-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| idex | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| idexx-laboratories | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ieit-systems | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| ies-holdings | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| illinois-tool-works | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| illumina | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| immunitybio | stock | 3 | 0 | INSUFFICIENT_ISSUERS |
| imperial-oil-limited | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| incyte | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| indie-semiconductor | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| industrial-and-commercial-bank-of-china | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| infleqtion | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| infosys-limited | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| ingenic-semiconductor-beijing-junzheng | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| ingersoll-rand | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| innio-group | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| innodata | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| innolux | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| innovator-equity-defined-protection-etf-1-yr-april | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| innovator-equity-defined-protection-etf-1-yr-august | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| innovator-equity-defined-protection-etf-1-yr-december | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| innovator-equity-defined-protection-etf-1-yr-february | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| innovator-equity-defined-protection-etf-1-yr-january | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| innovator-equity-defined-protection-etf-1-yr-july | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| innovator-equity-defined-protection-etf-1-yr-june | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| innovator-equity-defined-protection-etf-1-yr-march | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| innovator-equity-defined-protection-etf-1-yr-may | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| innovator-equity-defined-protection-etf-1-yr-november | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| innovator-equity-defined-protection-etf-1-yr-october | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| innovator-equity-defined-protection-etf-1-yr-september | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| innovent-biologics | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| insmed | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| insulet-corporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| interactive-brokers-group | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| intercontinental-exchange | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| intercontinental-hotels-group-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| international-flavors-fragrances | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| international-paper | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| international-seaways | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| invesco-db-commodity-index-tracking-fund | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| invesco-exchange-traded-fund-trust-invesco-water-resources-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| invesco-galaxy-bitcoin-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| invesco-ltd | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| invesco-nasdaq-100-etf | etf | 2 | 0 | INSUFFICIENT_ISSUERS |
| invesco-optimum-yld-dvsfd-cmd-str-no-k-1-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| invesco-phlx-semiconductor-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| invesco-qqq-trust-series-1 | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| invesco-s-p-500-momentum-etf | etf | 2 | 0 | INSUFFICIENT_ISSUERS |
| invesco-short-term-treasury-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| invesco-solar-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| investment-managers-series-trust-ii-tradr-2x-short-tsla-daily-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| invitation-homes | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ionis-pharmaceuticals | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| ipath-series-b-s-p-500-vix-short-term-futures-etn | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| iqe-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| iqvia | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| iridium-communications | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| iron-mountain | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ishares-0-1-year-treasury-bond-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-1-3-year-treasury-bond-etf | etf | 3 | 1 | INSUFFICIENT_ISSUERS |
| ishares-3-7-year-treasury-bond-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-7-10-year-treasury-bond-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| ishares-a-i-innovation-and-tech-active-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-aaa-a-rated-corporate-bond-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-aaa-clo-active-etf | etf | 3 | 1 | INSUFFICIENT_ISSUERS |
| ishares-biotechnology-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| ishares-bitcoin-premium-income-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-broad-usd-high-yield-corporate-bond-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| ishares-china-large-cap-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| ishares-core-msci-eafe-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| ishares-core-msci-emerging-markets-etf | etf | 3 | 2 | INSUFFICIENT_ISSUERS |
| ishares-core-s-p-500-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| ishares-core-s-p-midcap-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| ishares-core-s-p-small-cap-etf | etf | 0 | 0 | INSUFFICIENT_ISSUERS |
| ishares-core-s-p-total-us-stock-market-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| ishares-core-us-aggregate-bond-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| ishares-defense-industrials-active-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-ethereum-trust | etf | 3 | 1 | INSUFFICIENT_ISSUERS |
| ishares-euro-high-yield-corporate-bond-usd-hedged-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-expanded-tech-software-etf | etf | 3 | 1 | INSUFFICIENT_ISSUERS |
| ishares-flexible-income-active-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| ishares-floating-rate-loan-active-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-global-clean-energy-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| ishares-global-government-bond-usd-hedged-active-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-global-timber-forestry-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| ishares-high-yield-active-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-high-yield-corporate-bond-bw-strat-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-high-yield-systematic-bond-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-iboxx-inv-grade-corporate-bond-etf | etf | 0 | 0 | INSUFFICIENT_ISSUERS |
| ishares-international-country-rotation-active-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-investment-grade-systematic-bond-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-j-p-morgan-em-local-currency-bond-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-large-cap-core-active-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-msci-brazil-etf | etf | 3 | 1 | INSUFFICIENT_ISSUERS |
| ishares-msci-chile-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| ishares-msci-eafe-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| ishares-msci-eafe-value-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-msci-emerging-markets-etf | etf | 3 | 1 | INSUFFICIENT_ISSUERS |
| ishares-msci-france | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-msci-germany | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-msci-india-etf | etf | 3 | 1 | INSUFFICIENT_ISSUERS |
| ishares-msci-indonesia-etf | etf | 0 | 0 | INSUFFICIENT_ISSUERS |
| ishares-msci-japan-etf | etf | 3 | 1 | INSUFFICIENT_ISSUERS |
| ishares-msci-taiwan-etf | etf | 2 | 0 | INSUFFICIENT_ISSUERS |
| ishares-msci-united-kingdom | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-russell-1000-growth-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| ishares-russell-2000-value-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| ishares-s-p-small-cap-600-value-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-securitized-income-active-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-short-duration-bond-active-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-systematic-alternatives-active-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-systematic-bond-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-tips-bond-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| ishares-total-return-active-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-treasury-bond-0-1yr-ucits-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| ishares-treasury-bond-1-3yr-ucits-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| ishares-trust-ishares-core-high-dividend | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| ishares-us-equity-factor-rotation-active-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-us-industry-rotation-active-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| ishares-us-technology-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| itt | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| j-m-smucker | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| j-t-global-express | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| jack-henry-associates | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| jacobs-solutions | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| james-hardie-industries-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| janus-henderson-b-bbb-clo-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| jazz-pharmaceuticals-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| jb-hunt-transport-services | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| jbs-s-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| jd-com | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| jd-health-international | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| jd-logistics | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| jefferies-financial-group-inc | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| jersey-mike-s-subs | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| jfrog-ltd | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| jiangsu-etern-company-limited-yongding | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| jiangsu-hengrui-pharmaceuticals | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| jiangsu-lettall-electronic | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| jiangsu-zhongtian-technology | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| jio-pre-ipo | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| joby-aviation | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| johnson-controls | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| jones-lang-lasalle | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| jpmorgan-equity-premium-income-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| jpmorgan-nasdaq-equity-premium-income-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| jpmorgan-ultra-short-income | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| jusung-engineering | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| kakao | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| kalshi-pre-ipo | stock | 2 | 2 | INSUFFICIENT_ISSUERS |
| kanzhun | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| karman-holdings | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| kaspi-kz-jsc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| kayne-anderson-bdc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| kb-financial-group | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| kb-financial-group-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| ke-holdings-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| keel-infrastructure | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| kenvue | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| keurig-dr-pepper | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| keycorp | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| keyence | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| keysight-technologies | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| kia | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| kimberly-clark | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| kimco-realty | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| kinder-morgan | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| kingboard-holdings | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| kingboard-laminates-holdings | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| kinross-gold | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| kinsus-interconnect-technology | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| kioxia | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| kkr | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| klarna-group-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| knight-swift-transportation | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| knowledge-atlas-technology | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| kodiak-sciences | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| kohls | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| kokusai-electric | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| koninklijke-philips-nv | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| kopin | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| korea-electric-power-corporation-kepco | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| kraneshares-csi-china-internet-etf | etf | 3 | 1 | INSUFFICIENT_ISSUERS |
| kraneshares-sse-star-market-50-index-etf | etf | 2 | 0 | INSUFFICIENT_ISSUERS |
| kraneshares-wahed-alternative-income-index-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| kraq | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| krispy-kreme | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| krystal-biotech | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| kuaishou-technology | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| kunlun-energy | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| kweichow-moutai | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| kyivstar-group | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| kymera-therapeutics | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| l3harris-technologies | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| labcorp-holdings | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| lamar-advertising | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| laopu-gold | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| largan-precision | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| las-vegas-sands | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| lasertec | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| latam-airlines-group-s-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| lattice-semiconductor | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| lead | commodity | 0 | 0 | INSUFFICIENT_ISSUERS |
| leidos | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| lennar | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| lennar-corporation-class-b | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| lennox-international | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| lenovo-group | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| leonardo-drs | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| leverage-shares-2x-long-crcl-daily-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| leverage-shares-2x-long-sk-hynix-daily-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| leverage-shares-2x-long-spcx-daily-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| leverage-shares-2x-short-spacex-daily-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| levi-strauss-co | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| lg-electronics | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| lg-energy-solution | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| li-auto | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| liberty-live-class-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| liberty-live-class-c | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| liberty-media | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| life-time-group-holdings | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| lightpath-technologies | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| lightwave-logic | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| lincoln-electric | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| linde-plc | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| lineage | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| lion-group-holding | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| liquidia | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| listed-funds-trust-wahed-dow-jones-islamic-world-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| listed-funds-trust-wahed-ftse-usa-shariah-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| littelfuse | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| live-nation-entertainment | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| loblaw-companies-limited | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| loews | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| logitech-international-s-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| lowe-s | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| lpl-financial | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| lucid-group | stock | 3 | 0 | INSUFFICIENT_ISSUERS |
| luxshare-precision-industry | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| lyft | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| lyondellbasell-industries | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| m-t-bank | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| madison-air-solutions-corp | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| madison-square-garden-sports-corp | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| madrigal-pharmaceuticals | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| magna-international-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| magnum-ice-cream | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| main-street-capital | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| manhattan-associates | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| manulife-financial-corporation | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| maplebear-inc-instacart | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| marathon-petroleum | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| markel | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| marqeta | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| marriott-international | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| marsh | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| martin-marietta-materials | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| masco | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| mastec | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| match-group | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| maxlinear | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| mccormick | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| mccormick-company-incorporated-non-voting | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| mckesson | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| mediatek | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| medline | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| medpace-holdings | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| medtronic | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| meitu | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| meituan | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| methode-electronics | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| metlife | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| mettler-toledo-international | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| mgm-resorts-international | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| microchip-technology | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| microvision | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| mid-america-apartment-communities | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| midcap-financial-investment | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| midea-group | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| millicom-international-cellular-s-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| minimax-group | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| mitsubishi | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| mitsubishi-electric-corporation-melco | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| mitsubishi-ufj-financial-group-adr | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| mitsubishi-ufj-financial-group-mufg | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| mixue | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| mks-inc | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| mmg | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| mobileye-global | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| modine-manufacturing | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| molina-healthcare | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| molson-coors-beverage | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| monday-com | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| mondelez-international | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| monolithic-power-systems | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| monster | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| montage-technology | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| moody-s | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| moog-inc-class-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| moog-inc-class-b | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| moonshot-pre-ipo | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| morgan-stanley | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| morgan-stanley-direct-lending-fund | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| motorola-solutions | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| mplx-lp | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| msci | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| mtr | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| mueller-industries | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| murata-manufacturing | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| murata-manufacturing-corporation | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| murphy-usa-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| myr-group | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| nakamoto | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| nan-ya-plastics | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| nan-ya-printed-circuit-board | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| nano-nuclear-energy | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| nanya-technology | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| nasdaq-inc | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| natera | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| national-beverage | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| natural-gas-futures | commodity | 0 | 0 | INSUFFICIENT_ISSUERS |
| natwest | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| naura-technology-group | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| navan | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| naver | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| navitas-semiconductor | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| nec-corporation | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| netapp | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| netcapital | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| netease | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| neuralink-pre-ipo | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| neurocrine-biosciences | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| new-mountain-finance | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| new-york-times | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| newegg-commerce | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| news-corporation-class-a | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| news-corporation-class-b | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| nextpower | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| nickel | commodity | 0 | 0 | INSUFFICIENT_ISSUERS |
| nintendo | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| nisource | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| nlight | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| nnn-reit | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| nomura-holdings | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| nongfu-spring | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| nordic-american-tankers | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| nordson | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| norfolk-southern | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| northern-trust | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| northrop-grumman | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| norwegian-cruise-line-holdings-ltd | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| nova | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| novartis-ag | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| novavax | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| nrg-energy | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| nu | stock | 3 | 0 | INSUFFICIENT_ISSUERS |
| nucor | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| nutanix | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| nutrien | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| nvent-electric | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| nvr | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| nxp-semiconductors | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| o-reilly-automotive | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| oaktree-specialty-lending | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| occidental-petroleum | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| oceaneering-international | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| offerpad-solutions | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| oge-energy-corp | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| okeanis-eco-tankers | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| okta | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| old-dominion-freight-line | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| old-national-bancorp | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| old-republic-international-corporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| omega-healthcare-investors | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| omeros | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| omnicom | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| on-holding-ag | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| one-stop-systems | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| oneok | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| opera | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| orix-corporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| oruka-therapeutics | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| oscar-health | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| oshkosh-corporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| otis-worldwide | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| oura-pre-ipo | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| ouster | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| ovintiv | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| owens-corning | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| paccar | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| packaging-corp-of-america | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| palatin-technologies | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| palladium | commodity | 0 | 0 | INSUFFICIENT_ISSUERS |
| pan-american-silver-corp | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| panasonic-holdings | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| papa-john-s-international | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| paramount-skydance | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| parker-hannifin | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| paychex | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| paycom-software | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| paypay-corporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| pearson-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| peloton-interactive | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| pembina-pipeline-corporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| penguin-solutions | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| penske-automotive-group | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| pentair-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| penumbra | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| performance-food | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| peric-special-gases | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| pershing-square-holdings-ltd | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| petco-health-and-wellness-company | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| petrobras | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| philip-morris | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| phillips-66 | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| picc-property-and-casualty | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| pimco-0-5-year-high-yield-corporate-bond-index-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| ping-an-insurance-group-co-of-china | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| pinnacle-financial-partners | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| pinnacle-west-capital | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| plains-all-american-pipeline | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| planet-fitness | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| platinum | commodity | 0 | 0 | INSUFFICIENT_ISSUERS |
| playboy | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| plug-power | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| plus-korea-defense-industry-index-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| pnc-financial-services | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| poet-technologies | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| polymarket-pre-ipo | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| pop-mart-international | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| popular | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| posco-holdings-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| postal-savings-bank-of-china | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| powell-industries | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| power-assets | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| power-integrations | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| powerchip-semiconductor-manufacturing | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| ppg-industries | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ppl | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| prada | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| praxis-precision-medicines | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| primerica | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| primo-water-corporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| primoris-services | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| principal-financial | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| procure-etf-trust-ii-procure-space-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| progressive | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| prologis-inc | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| propetro-holding | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| proshares-bitcoin-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| proshares-nasdaq-100-high-income-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| proshares-short-bitcoin-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| proshares-short-qqq | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| proshares-short-s-p500 | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| proshares-ultra-crc | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| proshares-ultra-qqq | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| proshares-ultra-sk-hynix | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| proshares-ultra-vix-short-term-futures-etf | etf | 2 | 0 | INSUFFICIENT_ISSUERS |
| proshares-ultrapro-s-p500-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| proshares-ultrapro-short-s-p-500 | etf | 2 | 0 | INSUFFICIENT_ISSUERS |
| proshares-ultrashort-20-year-treasury | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| proshares-ultrashort-s-p500 | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| prospect-capital | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| prosperity-bancshares | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| protagonist-therapeutics | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| prudential-financial | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| prudential-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| pt-telkom-indonesia-persero-tbk | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| ptc | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| public-service-enterprise | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| public-storage | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| pultegroup | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| purecycle-technologies | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| puya-semiconductor-shanghai | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| qiagen | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| qnity-electronics | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| quantinuum | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| quantumscape | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| quest-diagnostics | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| qxo | stock | 3 | 0 | INSUFFICIENT_ISSUERS |
| rackspace-technology | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| ralph-lauren | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ramaco-resources-class-a | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| rambus | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| raymond-james-financial | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| rb-global | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| rbc-bearings-incorporated | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| realloys | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| realreal | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| realty-income | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| recruit-holdings | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| recursion-pharmaceuticals | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| red-cat-holdings | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| regal-rexnord | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| regency-centers | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| regeneron-pharmaceuticals | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| regions-financial | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| reinsurance-group-of-america | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| reliance | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| relx-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| renaissancere | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| renesas-electronics | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| rentokil-initial-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| republic-services | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| resmed | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| restaurant-brands-international | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| revolution-medicines | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| revvity | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| richtech-robotics | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| rio-tinto | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| rocket | stock | 3 | 0 | INSUFFICIENT_ISSUERS |
| rogers-communications-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| roivant-sciences | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| roku | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| rollins | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| rolls-royce-holdings-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| root | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| roper-technologies | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ross-stores | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| roundhill-magnificent-seven-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| roundhill-meme-stock-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| roundhill-neocloud-etf | etf | 0 | 0 | INSUFFICIENT_ISSUERS |
| roundhill-photonics-optics-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| roundhill-t-rex-2x-long-dram-daily-target-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| royal-caribbean | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| royal-gold | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| royalty-pharma | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| rpm-international | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| rtx | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| rubrik | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| rumble | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ryan-specialty-holdings | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ryder-system | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| s-p-global | stock | 2 | 2 | INSUFFICIENT_ISSUERS |
| saia | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| sailpoint | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| samsara | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| samsung-biologics | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| samsung-electro-mechanics | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| samsung-electronics | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| samsung-kodex-200-etf | etf | 0 | 0 | INSUFFICIENT_ISSUERS |
| samsung-life-insurance | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| samsung-sdi | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| sands-china | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| sanmina-corporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| sap | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| sba-communications | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| schrodinger | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| schwab-international-equity-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| schwab-us-dividend-equity-etf | etf | 2 | 0 | INSUFFICIENT_ISSUERS |
| schwab-us-reit-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| scorpio-tankers | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| sea | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| securitize | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| sei-investments-company | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| sellas-life-sciences-group | stock | 3 | 0 | INSUFFICIENT_ISSUERS |
| semiconductor-manufacturing-international-smic | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| sempra | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| semtech | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| sensetime | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| serve-robotics | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| service-corporation-international | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| sezzle | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| shandong-sinocera-functional-material | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| sharetronic-data-technology-xiechuang-data | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| sharkninja | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| sharonai | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| shein-global | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| shell | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| shengyi-technology | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| shenzhen-longsys-electronics | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| shenzhen-sdmc-technology-pre-ipo | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| shenzhen-techwinsemi-technology-demingli | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| shenzhen-xunce-technology | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| shenzhou-international | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| sherwin-williams | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| shin-etsu-chemical | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| shinhan-financial-group | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| shinhan-financial-group-co-ltd | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| sidus-space | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| silicon-motion-technology | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| silver | commodity | 4 | 0 | SOLANA_TARGET_REQUIRED |
| simon-property | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| simplify-volatility-premium-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| simply-good-foods | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| sino-biopharmaceutical | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| sino-land | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| sinotruk | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| sirius-xm-holdings-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| sitc-international | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| sitime | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| sivers-semiconductors-ab | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| six-flags-entertainment | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| sixth-street-specialty-lending | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| sk | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| sk-hynix-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| sk-innovation | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| sk-square | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| sk-telecom-co-ltd | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| skyworks-solutions | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| slb | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| smartbird | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| smith-nephew-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| smith-wesson-brands | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| smithfield-foods | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| smj-international-holdings | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| smoore-international | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| smurfit-westrock | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| snap-on | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| sociedad-quimica-y-minera-de-chile-s-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| softbank-group | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| soitec-s-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| solaredge-technologies | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| solstice-advanced-materials | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| solventum-corporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| somnigroup-international | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| sony | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| sony-group | stock | 3 | 0 | INSUFFICIENT_ISSUERS |
| southern | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| southern-copper | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| southstate-corporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| sp-funds-dow-jones-global-sukuk-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| sp-funds-s-p-500-sharia-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| sp-funds-s-p-global-reit-sharia-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| sp-funds-s-p-global-technology-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| sp-funds-s-p-world-ex-us-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| spacex-pre-ipo | stock | 3 | 3 | INSUFFICIENT_ISSUERS |
| spdr-bloomberg-1-3-month-t-bill-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| spdr-bridgewater-all-weather-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| spdr-euro-stoxx-50 | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| spdr-s-p-biotech-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| sphere-entertainment | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| spotify | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| sprott-funds-trust-sprott-junior-uranium-miners-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| sprott-nickel-miners-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| sprott-uranium-miners-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| spx-technologies | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| ss-c-technologies | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| stablecoinx | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| standardaero | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| stanley-black-decker | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| state-street | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| state-street-blackstone-senior-loan-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| state-street-consumer-staples-select-sector-spdr-etf | etf | 0 | 0 | INSUFFICIENT_ISSUERS |
| state-street-energy-select-sector-spdr-fund | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| state-street-financial-select-sector-spdr-etf | etf | 0 | 0 | INSUFFICIENT_ISSUERS |
| state-street-industrial-select-sector-spdr-etf | etf | 0 | 0 | INSUFFICIENT_ISSUERS |
| state-street-spdr-dow-jones-industrial-average-etf-trust | etf | 2 | 0 | INSUFFICIENT_ISSUERS |
| state-street-spdr-nuveen-ice-high-yield-municipal-bond-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| state-street-spdr-portfolio-s-p-500-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| state-street-spdr-s-p-oil-gas-exploration-production-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| state-street-technology-select-sector-spdr-etf | etf | 3 | 0 | INSUFFICIENT_ISSUERS |
| stellantis-n-v | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| steris-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| sterling-infrastructure | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| stifel-financial-corp | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| stmicroelectronics | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| stonex | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| strategy-pp-fixed | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| strategy-stride-preferred | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| strategy-strife-preferred | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| strive-inc-15-series-a-perpetual-sats-preferred-stock | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| stryker | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| sui | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| sumitomo-electric-industries | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| summit-therapeutics-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| sun-communities | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| sun-life-financial-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| sunac-china-holdings | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| sunbelt-rentals-holdings | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| suncor-energy | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| sungrow-power-supply | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| sunny-optical-technology-group | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| sunoco-lp | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| sunrun | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| suzano-s-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| suzhou-dongshan-precision-manufacturing | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| sweetgreen | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| swire-properties | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| symbotic | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| synchrony-financial | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| synopsys | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| sysco | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| t-mobile-us | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| t-rex-2x-inverse-crcl-daily-target-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| t-rex-2x-inverse-mstr-daily-target-etf | etf | 2 | 0 | INSUFFICIENT_ISSUERS |
| t-rex-2x-inverse-tesla-daily-target-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| t-rex-2x-long-bmnr-daily-target-etf | etf | 0 | 0 | INSUFFICIENT_ISSUERS |
| t-rex-2x-long-mstr-daily-target-etf | etf | 2 | 0 | INSUFFICIENT_ISSUERS |
| t-rex-2x-long-sndk-daily-target-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| t-rowe-price | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| t-rowe-price-technology-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| t1-energy | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| taiwan-semiconductor-manufacturing-co-ltd | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| taiwan-union-technology-corporation | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| taiyo-yuden | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| takeda-pharmaceutical | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| takeda-pharmaceutical-company-limited | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| talen-energy | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| taoweave | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| tapestry | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| targa-resources | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| target | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| taskus | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| tc-energy | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| td-synnex | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| te-connectivity | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| technipfmc-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| teck-resources-limited | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| teekay-tankers | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| teledyne-technologies | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| telefonaktiebolaget-lm-ericsson-adr | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| telefonica-brasil-s-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| telus-corporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| tema-memory-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| tema-photonics-optical-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| tema-space-innovators-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| tempus-ai | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| tenaris-s-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| tencent | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| tencent-holdings | stock | 3 | 0 | INSUFFICIENT_ISSUERS |
| tencent-music-entertainment-group | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| tenet-healthcare | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ternium-s-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| teucrium-wheat-fund | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| teva-pharmaceutical-industries-ltd | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| texas-pacific-land | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| texas-roadhouse | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| textron | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| tfi-international-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| tg-therapeutics | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| the-aes-corporation | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| the-carlyle | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| the-cigna | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| the-cooper-companies | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| the-ensign-group | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| the-estee-lauder-companies | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| the-hartford-insurance | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| the-hershey | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| the-kraft-heinz | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| the-kroger | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| the-southern-company-5-25-jr-sub-nts | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| the-timken-company | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| the-toro-company | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| the-toronto-dominion-bank | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| the-trade-desk | stock | 4 | 0 | SOLANA_TARGET_REQUIRED |
| the-travelers-companies | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| the-wharf-holdings | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| thermo-fisher-scientific | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| thomson-reuters-corporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| tidal-trust-ii-defiance-oil-enhanced-options-income-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| tim-s-a-brazil | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| tingyi | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| tjx-companies | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| tko-group-holdings | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| toast | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| tokyo-electron | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| toll-brothers | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ton | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| tongfu-microelectronics | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| tootsie-roll-industries | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| toppoint-holdings | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| tower-semiconductor | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| toyota | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| toyota-motor | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| tpg-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| tracker-fund-of-hong-kong | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| tractor-supply | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| tradeweb-markets | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| tradr-2x-long-asts-daily-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| tradr-2x-long-ibm-daily-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| tradr-2x-long-sndk-daily-etf | etf | 3 | 1 | INSUFFICIENT_ISSUERS |
| tradr-2x-short-sndk-daily-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| tradr-2x-short-spacex-daily-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| trane-technologies | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| transdigm | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| transunion | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| trex-company | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| trimble | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| trinity-capital | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| trip-com-group | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| tron | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| truist-financial | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| tsakos-energy-navigation | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| ttm-technologies | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| twenty-one-capital | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| twilio | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| twist-bioscience | stock | 2 | 2 | INSUFFICIENT_ISSUERS |
| tyler-technologies | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| tyson-foods | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| u-haul-holding-company | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| u-haul-holding-company-series-n-non-voting | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| u-s-bancorp | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ubiquiti-inc | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| udr | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| uipath | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| ul-solutions-inc | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ulta-beauty | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| ultra-clean-holdings | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| umb-financial-corporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| under-armour | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| unilever | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| unimicron-technology | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| union-pacific-corporation | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| uniqure | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| unisplendour-corporation-limited | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| united-airlines | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| united-microelectronics | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| united-microelectronics-corp | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| united-rentals | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| united-states-antimony | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| united-therapeutics | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| unity-software | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| universal-health-services | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| unum | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| unusual-machines | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| upstart | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| uranium-energy | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| us-brent-oil-fund | etf | 3 | 1 | INSUFFICIENT_ISSUERS |
| us-copper-index-fund | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| us-foods | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| us-natural-gas-fund | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| utilities-select-sector-spdr-fund | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| vale-sa | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| valero-energy | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| valkyrie-etf-trust-ii-coin-bitcoin-mining-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| valmont-industries | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| valvoline | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| vaneck-agribusiness-etf | etf | 0 | 0 | INSUFFICIENT_ISSUERS |
| vaneck-bitcoin-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| vaneck-clo-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| vaneck-digital-transformation-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| vaneck-gold-miners-etf | etf | 3 | 1 | INSUFFICIENT_ISSUERS |
| vaneck-oil-services-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| vaneck-rare-earth-and-strategic-metals-etf | etf | 3 | 1 | INSUFFICIENT_ISSUERS |
| vaneck-semiconductor-etf | etf | 6 | 0 | SOLANA_TARGET_REQUIRED |
| vaneck-steel-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| vaneck-uranium-and-nuclear | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| vanguard-dividend-appreciation-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| vanguard-energy-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| vanguard-ftse-emerging-markets-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| vanguard-ftse-europe-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| vanguard-growth-etf | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| vanguard-high-dividend-yield-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| vanguard-information-technology-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| vanguard-real-estate-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| vanguard-s-p-500-etf | etf | 3 | 1 | INSUFFICIENT_ISSUERS |
| vanguard-total-international-stock-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| vanguard-total-world | etf | 1 | 1 | INSUFFICIENT_ISSUERS |
| vanguard-value-etf | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| vaxcyte | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| veeva-systems | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| ventas | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| venture-global-lng-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| veon | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| veralto | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| veraxa-biotech-ag | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| verisign | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| verisk-analytics | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| viasat | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| viatris | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| viavi-solutions-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| vici-properties | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| vicor | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| victoria-s-secret | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| victory-giant-technology | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| vida-global | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| viking | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| viking-therapeutics | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| vinfast-auto | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| viper-energy | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| virgin-galactic | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| virtu-financial | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| vishay-intertechnology | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| vishay-precision-group | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| vista-energy-sab-de-cv-adr | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| visteon | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| vodafone-group-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| voya-financial | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| vulcan-materials | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| w-p-carey | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| w-r-berkley | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| w-w-grainger | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| wangsu-science-technology | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| warner-bros-discovery | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| warner-music-group-corp | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| waste-connections | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| waste-management | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| waterdrop | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| waters | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| waton-financial-ltd | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| watsco | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| watsco-class-b | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| watts-water-technologies | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| wayfair-inc | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| webull | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| wec-energy | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| welltower | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| weride | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| wesco-international | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| west-pharmaceutical-services | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| western-alliance-bancorporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| western-midstream | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| western-union | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| westinghouse-air-brake-technologies | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| westlake | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| weyerhaeuser | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| wh | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| wharf-real-estate-investment | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| wheaton-precious-metals | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| williams | stock | 3 | 2 | INSUFFICIENT_ISSUERS |
| williams-sonoma | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| willis-towers-watson-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| winbond-electronics | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| wingstop | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| wintrust-financial-corporation | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| wipro-limited | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| wisdomtree | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| wisdomtree-bitcoin-fund | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| wisdomtree-floating-rate-treasury-fund | etf | 3 | 1 | INSUFFICIENT_ISSUERS |
| wisdomtree-us-quality-dividend-growth-fund | etf | 2 | 1 | INSUFFICIENT_ISSUERS |
| wise-plc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| wolfspeed | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| woodside-energy-group-ltd | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| woodward | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| woori-financial-group-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| workday | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| world-acceptance | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| worthington-steel | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| wuxi-apptec | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| wuxi-biologics | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| wuxi-taiji-industry | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| wuxi-xdc-cayman | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| ww-international | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| wynn-resorts-limited | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| xai-pre-ipo | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| xanadu-quantum | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| xcel-energy | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| xerox-holdings | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| xiaomi | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| xmax-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| xos | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| xp | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| xpeng | stock | 2 | 0 | INSUFFICIENT_ISSUERS |
| xpo | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| xponential-fitness | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| xylem | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| yageo | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| yangtze-optical-fibre-and-cable-jsc | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| yeti-holdings | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| yieldmax-mstr-option-income-strategy-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| yieldmax-ultra-option-income-strategy-etf | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| yieldmax-universe-fund-of-option-income-etfs | etf | 1 | 0 | INSUFFICIENT_ISSUERS |
| ypf-sociedad-anonima | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| yuanjie-semiconductor-technology | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| yum-china-holdings | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| yushu-technology | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| yy-group-holding | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| zebra-technologies | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| zeta-global-holdings | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| zhaojin-mining-industry | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| zhen-ding-technology | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| zhongji-innolight | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| zhongji-innolight-h-shares | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| zijin-gold-international | stock | 1 | 1 | INSUFFICIENT_ISSUERS |
| zijin-mining-group | stock | 0 | 0 | INSUFFICIENT_ISSUERS |
| zimmer-biomet | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| zinc | commodity | 0 | 0 | INSUFFICIENT_ISSUERS |
| zions-bancorporation-n-a | stock | 1 | 0 | INSUFFICIENT_ISSUERS |
| zoetis | stock | 2 | 1 | INSUFFICIENT_ISSUERS |
| zscaler | stock | 3 | 1 | INSUFFICIENT_ISSUERS |
| zto-express-cayman-inc | stock | 1 | 0 | INSUFFICIENT_ISSUERS |

