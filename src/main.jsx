import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Route, Routes } from 'react-router-dom'
import App from './pages/App'
import Layout from './components/Layout'
import AvailableGame from './components/AvailableGame'
import Roulette from './pages/Roulette'
import NotFound from './pages/NotFound'
import "./index.css"
import RandNumGen from './pages/RandNumGen'
import SecretFriend from './pages/SecretFriend'
import SecretFriendAdmin from './pages/SecretFriendAdmin'
import SecretFriendReveal from './pages/SecretFriendReveal'

const secretFriendRoutes = [
	{ path: '/secret-friend', page: <SecretFriend /> },
	{ path: '/secret-friend/admin/:token', page: <SecretFriendAdmin /> },
	{ path: '/secret-friend/reveal/:token', page: <SecretFriendReveal /> },
]

createRoot(document.getElementById('root')).render(
	<StrictMode>
		<HashRouter>
			<Routes>
				<Route element={<Layout />}>
					<Route path='/' element={<App />} />
					<Route path='/roulette' element={<Roulette />} />
					<Route path='/rand-num-generator' element={<RandNumGen />} />
					{secretFriendRoutes.map(({ path, page }) => (
						<Route key={path} path={path} element={<AvailableGame id='secret-friend'>{page}</AvailableGame>} />
					))}
					<Route path='/*' element={<NotFound />} />
				</Route>
			</Routes>
		</HashRouter>
	</StrictMode>,
)
